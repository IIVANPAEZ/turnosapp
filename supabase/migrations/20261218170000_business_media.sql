-- =============================================================================
-- Logo y portada del negocio (página de reservas y "Mi turno"), en los dos planes.
--
-- Las imágenes van en el bucket público "business-media", en la carpeta del negocio:
--   {business_id}/logo-{momento}.webp · {business_id}/cover-{momento}.webp
-- La app las achica en el navegador antes de subir (logo 400×400, portada 1500×500).
-- Leer: cualquiera (se muestran en la página pública). Subir/borrar: dueño o admin,
-- solo dentro de la carpeta de su negocio.
-- =============================================================================

alter table public.businesses
  add column logo_path text
    constraint businesses_logo_path_ok check (logo_path is null or (logo_path ~ '^[0-9a-f-]{36}/logo-[0-9]+\.(webp|jpg|png)$')),
  add column cover_path text
    constraint businesses_cover_path_ok check (cover_path is null or (cover_path ~ '^[0-9a-f-]{36}/cover-[0-9]+\.(webp|jpg|png)$'));

-- La ruta tiene que ser de la carpeta del propio negocio.
alter table public.businesses
  add constraint businesses_media_own_folder check (
    (logo_path is null or left(logo_path, 36) = id::text)
    and (cover_path is null or left(cover_path, 36) = id::text)
  );

grant update (logo_path, cover_path) on public.businesses to authenticated;

-- Bucket público, solo imágenes y hasta 2 MB (lo achicado pesa mucho menos).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('business-media', 'business-media', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- ¿El usuario es dueño/admin del negocio de esa carpeta?
create function private.can_manage_business_media(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.businesses b
    where b.id::text = (storage.foldername(p_name))[1]
      and private.has_business_role(b.id, array['owner', 'admin']::public.member_role[])
  );
$$;

revoke execute on function private.can_manage_business_media(text) from public, anon;
grant execute on function private.can_manage_business_media(text) to authenticated;

create policy "business-media: dueño/admin ven su carpeta"
  on storage.objects for select to authenticated
  using (bucket_id = 'business-media' and (select private.can_manage_business_media(name)));

create policy "business-media: dueño/admin suben"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'business-media' and (select private.can_manage_business_media(name)));

create policy "business-media: dueño/admin reemplazan"
  on storage.objects for update to authenticated
  using (bucket_id = 'business-media' and (select private.can_manage_business_media(name)))
  with check (bucket_id = 'business-media' and (select private.can_manage_business_media(name)));

create policy "business-media: dueño/admin borran"
  on storage.objects for delete to authenticated
  using (bucket_id = 'business-media' and (select private.can_manage_business_media(name)));

-- Página de reservas: suma logo y portada (cambia lo que devuelve: borrar y crear).
drop function public.public_business(text);

create function public.public_business(p_slug text)
returns table (
  name text,
  slug text,
  category public.business_category,
  description text,
  city text,
  address text,
  whatsapp text,
  timezone text,
  booking_enabled boolean,
  booking_max_days integer,
  maps_url text,
  logo_path text,
  cover_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  select b.name, b.slug, b.category, b.description, b.city, b.address, b.whatsapp,
         b.timezone, b.booking_enabled and (b.access_until is null or b.access_until > now()),
         b.booking_max_days, b.maps_url, b.logo_path, b.cover_path
  from public.businesses b
  where b.slug = lower(btrim(p_slug));
$$;

revoke execute on function public.public_business(text) from public;
grant execute on function public.public_business(text) to anon, authenticated;

-- "Mi turno": suma el logo del negocio (cambia lo que devuelve: borrar y crear).
drop function public.client_appointment(text);

create function public.client_appointment(p_token text)
returns table (
  token             text,
  status            public.appointment_status,
  day               date,
  start_time        time,
  end_time          time,
  service_name      text,
  price             integer,
  price_type        public.price_type,
  client_name       text,
  business_name     text,
  business_slug     text,
  business_whatsapp text,
  business_address  text,
  business_city     text,
  business_maps_url text,
  timezone          text,
  was_rescheduled   boolean,
  client_action     text,
  change_until      timestamptz,
  can_confirm       boolean,
  can_change        boolean,
  booking_enabled   boolean,
  can_reschedule    boolean,
  business_logo_path text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid := private.appointment_by_token(p_token);
begin
  if v_id is null then
    return;
  end if;

  return query
  select a.manage_token,
         a.status,
         (a.starts_at at time zone b.timezone)::date,
         (a.starts_at at time zone b.timezone)::time,
         (a.ends_at at time zone b.timezone)::time,
         a.service_name,
         a.price,
         a.price_type,
         split_part(btrim(c.full_name), ' ', 1),
         b.name,
         b.slug,
         b.whatsapp,
         b.address,
         b.city,
         b.maps_url,
         b.timezone,
         a.manage_token <> p_token,
         a.client_action,
         a.starts_at - make_interval(hours => b.client_change_min_hours),
         a.status = 'pending' and a.starts_at > now(),
         ch.can_change,
         b.booking_enabled,
         ch.can_change and b.booking_enabled,
         b.logo_path
  from public.appointments a
  join public.businesses b on b.id = a.business_id
  join public.clients c on c.id = a.client_id
  cross join lateral (
    select a.status in ('pending', 'confirmed')
           and now() <= a.starts_at - make_interval(hours => b.client_change_min_hours) as can_change
  ) ch
  where a.id = v_id;
end;
$$;

revoke execute on function public.client_appointment(text) from public;
grant execute on function public.client_appointment(text) to anon, authenticated;
