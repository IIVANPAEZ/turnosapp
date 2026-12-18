-- =============================================================================
-- Plan pedido (pago pendiente).
--
-- Al crear la cuenta (o desde "Elegí tu plan") el negocio elige la prueba gratis o un plan pago.
-- Si elige uno pago queda en requested_plan hasta que TurnoPy confirma la transferencia:
-- mientras tanto usa la prueba (con lo del Básico) y el panel avisa "Esperando la confirmación de tu pago".
--
-- Al confirmar el pago (TurnoPy, a mano):
--   update public.businesses
--      set plan = requested_plan,
--          access_until = greatest(now(), coalesce(access_until, now())) + interval '1 month',
--          requested_plan = null, plan_requested_at = null
--    where slug = '...';
-- =============================================================================

alter table public.businesses
  add column requested_plan public.business_plan
    constraint businesses_requested_plan_paid check (requested_plan in ('basico', 'profesional')),
  add column plan_requested_at timestamptz;

comment on column public.businesses.requested_plan is
  'Plan pago que eligió el negocio y todavía no se confirmó (null = nada pendiente). Lo pide el dueño con request_plan; lo limpia TurnoPy al confirmar el pago.';

-- Pedir un plan pago (o, con null, volver a la prueba sin pedir nada). Solo dueño o administrador.
create function public.request_plan(p_plan public.business_plan)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business_id uuid;
begin
  select m.business_id into v_business_id
  from public.business_members m
  where m.user_id = (select auth.uid()) and m.is_active
  limit 1;

  if v_business_id is null then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if not private.has_business_role(v_business_id, array['owner', 'admin']::public.member_role[]) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_plan is not null and p_plan not in ('basico', 'profesional') then
    raise exception 'invalid_plan' using errcode = 'P0001';
  end if;

  update public.businesses
     set requested_plan = p_plan,
         plan_requested_at = case when p_plan is null then null else now() end
   where id = v_business_id;
end;
$$;

revoke execute on function public.request_plan(public.business_plan) from public, anon;
grant execute on function public.request_plan(public.business_plan) to authenticated;
