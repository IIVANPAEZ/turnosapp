-- =============================================================================
-- Planes: Básico, Profesional y Empresa.
--
-- * Cada negocio tiene un plan. Lo cambia el equipo de TurnoPy a mano (cuando el negocio paga):
--   no se puede editar desde la app (no hay permiso de update sobre la columna).
-- * Los negocios que ya existen pasan a Profesional (nadie pierde nada); los nuevos arrancan en Básico.
-- * Básico:
--   - no registra cobros (al finalizar solo se termina el turno): no se pueden insertar pagos;
--   - hasta 150 turnos por mes (sin contar cancelados): al llegar, se pausan las reservas online
--     de ese mes. Los turnos que carga el negocio a mano siguen funcionando.
-- =============================================================================

create type public.business_plan as enum ('basico', 'profesional', 'empresa');

alter table public.businesses add column plan public.business_plan not null default 'basico';
update public.businesses set plan = 'profesional';

comment on column public.businesses.plan is 'Plan del negocio. Lo cambia TurnoPy a mano; la app no lo puede editar.';

-- Turnos del mes (de la fecha dada, en la zona del negocio) que cuentan para el límite del Básico:
-- todos menos los cancelados y los reprogramados (cuenta el turno nuevo, no el viejo).
create function private.monthly_appointments(p_business_id uuid, p_at timestamptz)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.appointments a
  join public.businesses b on b.id = a.business_id
  where a.business_id = p_business_id
    and a.status <> 'cancelled'
    and a.rescheduled_to is null
    and date_trunc('month', a.starts_at at time zone b.timezone) = date_trunc('month', p_at at time zone b.timezone);
$$;

-- Para el aviso del Inicio: cuántos turnos lleva el negocio este mes (solo sus miembros).
create function public.monthly_appointment_count(p_business_id uuid)
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_business_member(p_business_id) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  return private.monthly_appointments(p_business_id, now());
end;
$$;
revoke execute on function public.monthly_appointment_count(uuid) from public, anon;
grant execute on function public.monthly_appointment_count(uuid) to authenticated;

-- Reservas online del Básico: hasta 150 turnos en el mes del turno.
-- No aplica a los turnos reprogramados (el turno viejo ya apunta al nuevo: es el mismo turno que se mueve).
create function private.check_monthly_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.source = 'online'
     and (select plan from public.businesses where id = new.business_id) = 'basico'
     and not exists (select 1 from public.appointments where rescheduled_to = new.id)
     and private.monthly_appointments(new.business_id, new.starts_at) >= 150 then
    raise exception 'monthly_limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger appointments_monthly_limit
  before insert on public.appointments
  for each row execute function private.check_monthly_limit();

-- Cobros solo en Profesional y Empresa (cubre "Finalizar con cobro" y "Registrar cobro").
create function private.check_payments_plan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select plan from public.businesses where id = new.business_id) = 'basico' then
    raise exception 'plan_basic' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger payments_plan
  before insert on public.payments
  for each row execute function private.check_payments_plan();
