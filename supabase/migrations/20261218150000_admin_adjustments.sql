-- =============================================================================
-- /admin, ajustes a mano:
--   is_platform_admin(): el panel muestra "Administración" solo a quien lo es (dice sí/no del usuario actual).
--   admin_cancel_request: borra un pedido de plan que nunca se pagó.
--   admin_update_business: cambia plan y vencimiento sin anotar un pago (Empresa, regalos, correcciones).
--     p_access_until null = sin vencimiento.
-- =============================================================================

create function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_platform_admin();
$$;

create function public.admin_cancel_request(p_business_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_platform_admin();

  update public.businesses
     set requested_plan = null, plan_requested_at = null
   where id = p_business_id;
  if not found then
    raise exception 'business_not_found' using errcode = 'P0002';
  end if;
end;
$$;

create function public.admin_update_business(
  p_business_id  uuid,
  p_plan         public.business_plan,
  p_access_until timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_platform_admin();

  if p_plan is null then
    raise exception 'invalid_plan' using errcode = 'P0001';
  end if;

  update public.businesses
     set plan = p_plan,
         access_until = p_access_until,
         -- Si pidió justo el plan que se le pone, el pedido ya está resuelto.
         requested_plan = case when requested_plan = p_plan then null else requested_plan end,
         plan_requested_at = case when requested_plan = p_plan then null else plan_requested_at end
   where id = p_business_id;
  if not found then
    raise exception 'business_not_found' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.is_platform_admin() from public, anon;
revoke execute on function public.admin_cancel_request(uuid) from public, anon;
revoke execute on function public.admin_update_business(uuid, public.business_plan, timestamptz) from public, anon;
grant execute on function public.is_platform_admin() to authenticated;
grant execute on function public.admin_cancel_request(uuid) to authenticated;
grant execute on function public.admin_update_business(uuid, public.business_plan, timestamptz) to authenticated;
