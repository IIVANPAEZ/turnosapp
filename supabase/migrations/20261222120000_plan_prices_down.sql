-- Precios de los planes: Básico ₲ 79.000 y Profesional ₲ 149.000 (antes 89.000 y 159.000).
-- Los pagos ya anotados conservan el monto con el que se confirmaron.
create or replace function private.plan_price(p_plan public.business_plan)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_plan when 'basico' then 79000 when 'profesional' then 149000 end;
$$;

revoke execute on function private.plan_price(public.business_plan) from public, anon, authenticated;
