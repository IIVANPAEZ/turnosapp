-- =============================================================================
-- Ubicación en el mapa: el negocio pega el link de Google Maps de su local en
-- Configuración y sus clientes ven "Cómo llegar" en la página de reservas y en
-- "Mi turno". Sin link no se muestra nada.
-- Solo se aceptan links de Google Maps (nadie puede poner un link cualquiera).
-- =============================================================================

alter table public.businesses
  add column maps_url text
  constraint businesses_maps_url_google check (
    maps_url is null or (
      length(maps_url) <= 500
      and maps_url ~ '^https://(maps\.app\.goo\.gl|goo\.gl/maps|(www\.)?google\.[a-z.]+/maps|maps\.google\.[a-z.]+)([/?]|$)'
    )
  );

grant update (maps_url) on public.businesses to authenticated;

-- Página de reservas: suma maps_url (cambia lo que devuelve: borrar y crear).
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
  maps_url text
)
language sql
stable
security definer
set search_path = ''
as $$
  select b.name, b.slug, b.category, b.description, b.city, b.address, b.whatsapp,
         b.timezone, b.booking_enabled, b.booking_max_days, b.maps_url
  from public.businesses b
  where b.slug = lower(btrim(p_slug));
$$;

revoke execute on function public.public_business(text) from public;
grant execute on function public.public_business(text) to anon, authenticated;

-- "Mi turno": suma business_maps_url.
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
  can_reschedule    boolean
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
         ch.can_change and b.booking_enabled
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
