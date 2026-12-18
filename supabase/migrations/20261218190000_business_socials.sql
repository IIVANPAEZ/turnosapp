-- =============================================================================
-- Redes del negocio en la página de reservas (Instagram, TikTok, Facebook).
-- Se guarda solo el nombre de usuario (sin @ ni link): la app arma el link a la red,
-- así nadie puede poner un link cualquiera en su página.
-- =============================================================================

alter table public.businesses
  add column instagram text constraint businesses_instagram_ok check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  add column tiktok text constraint businesses_tiktok_ok check (tiktok is null or tiktok ~ '^[A-Za-z0-9._]{2,24}$'),
  add column facebook text constraint businesses_facebook_ok check (facebook is null or facebook ~ '^[A-Za-z0-9.]{1,50}$');

grant update (instagram, tiktok, facebook) on public.businesses to authenticated;

-- Página de reservas: suma las redes (cambia lo que devuelve: borrar y crear).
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
  cover_path text,
  instagram text,
  tiktok text,
  facebook text
)
language sql
stable
security definer
set search_path = ''
as $$
  select b.name, b.slug, b.category, b.description, b.city, b.address, b.whatsapp,
         b.timezone, b.booking_enabled and (b.access_until is null or b.access_until > now()),
         b.booking_max_days, b.maps_url, b.logo_path, b.cover_path,
         b.instagram, b.tiktok, b.facebook
  from public.businesses b
  where b.slug = lower(btrim(p_slug));
$$;

revoke execute on function public.public_business(text) from public;
grant execute on function public.public_business(text) to anon, authenticated;
