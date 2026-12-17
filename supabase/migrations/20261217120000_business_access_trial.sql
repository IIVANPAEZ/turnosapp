-- =============================================================================
-- Prueba gratis de 14 días y vencimiento del acceso.
--
-- * businesses.access_until: hasta cuándo el negocio puede usar TurnoPy.
--   - Los negocios nuevos arrancan con 14 días de prueba (plan Básico, el default).
--   - Los que ya existen quedan sin vencimiento (null): son clientes que ya pagan.
--   - Cuando el negocio paga, el equipo de TurnoPy lo extiende a mano (y le pone el plan pagado).
--     La app no lo puede editar (no hay permiso de update sobre la columna).
-- * Con el acceso vencido:
--   - se pausan las reservas online (la página de reservas lo muestra como pausado);
--   - no se pueden cargar turnos ni cobros (el panel muestra "Tu prueba terminó").
--   No se borra nada: al extender access_until vuelve todo como estaba.
-- =============================================================================

alter table public.businesses add column access_until timestamptz;
-- El default va después de crear la columna: así los negocios que ya existen quedan en null.
alter table public.businesses alter column access_until set default (now() + interval '14 days');

comment on column public.businesses.access_until is
  'Hasta cuándo el negocio puede usar TurnoPy (null = sin vencimiento). Nuevos: 14 días de prueba. Lo extiende TurnoPy a mano cuando el negocio paga.';

-- ¿El negocio tiene el acceso vigente?
create function private.has_access(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select b.access_until is null or b.access_until > now()
                   from public.businesses b where b.id = p_business_id), false);
$$;

revoke execute on function private.has_access(uuid) from public, anon;
grant execute on function private.has_access(uuid) to authenticated;

-- Sin acceso no entran turnos: las reservas online responden como "reservas pausadas".
create function private.check_business_access()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_access(new.business_id) then
    -- Dos if separados: payments no tiene source.
    if tg_table_name = 'appointments' then
      if new.source = 'online' then
        raise exception 'booking_disabled' using errcode = 'P0001';
      end if;
    end if;
    raise exception 'access_expired' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger appointments_access
  before insert on public.appointments
  for each row execute function private.check_business_access();

create trigger payments_access
  before insert on public.payments
  for each row execute function private.check_business_access();

-- Página de reservas: con el acceso vencido se ve como "reservas pausadas" (misma firma: replace).
create or replace function public.public_business(p_slug text)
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
         b.timezone, b.booking_enabled and (b.access_until is null or b.access_until > now()),
         b.booking_max_days, b.maps_url
  from public.businesses b
  where b.slug = lower(btrim(p_slug));
$$;
