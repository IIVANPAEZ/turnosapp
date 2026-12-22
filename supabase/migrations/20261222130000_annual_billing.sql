-- =============================================================================
-- Pago anual (2 meses gratis: el año cuesta 10 meses).
--
--   businesses.billing:           cómo pagó el plan vigente ('mensual' | 'anual'; null = prueba, nunca pagó).
--   businesses.requested_billing: cómo quiere pagar el plan que pidió (va junto con requested_plan).
--
-- admin_confirm_payment(id, modo):
--   'mes'        → el plan pedido por 1 mes            (precio mensual)
--   'anual'      → el plan pedido por 12 meses         (precio mensual × 10)
--   'diferencia' → Básico pagado y vigente que pasa al Profesional, mantiene su vencimiento:
--                  mensual: la diferencia de un mes (Gs. 70.000);
--                  anual:   la diferencia anual ÷ 12 por cada mes que le queda (redondeando para arriba,
--                           máximo 12: los días de prueba que se sumaron no se cobran), redondeado a mil
--                           (private.upgrade_price).
-- Igual que PLAN_PRICE_GS / paymentQuote en frontend/src/lib/plans.ts.
-- =============================================================================

alter table public.businesses
  add column billing text constraint businesses_billing_check check (billing in ('mensual', 'anual')),
  add column requested_billing text constraint businesses_requested_billing_check check (requested_billing in ('mensual', 'anual'));

comment on column public.businesses.billing is
  'Cómo pagó el plan vigente: mensual o anual (null = nunca pagó). Lo pone TurnoPy al confirmar el pago.';
comment on column public.businesses.requested_billing is
  'Cómo quiere pagar el plan pedido (requested_plan): mensual o anual. Null = nada pendiente.';

-- Los que ya pagaron, pagaron por mes.
update public.businesses set billing = 'mensual' where last_paid_at is not null;
update public.businesses set requested_billing = 'mensual' where requested_plan is not null;

-- Historial: el modo 'anual' y cómo estaba el pago antes (para deshacer).
alter table private.platform_payments drop constraint platform_payments_mode_check;
alter table private.platform_payments
  add constraint platform_payments_mode_check check (mode in ('mes', 'anual', 'diferencia')),
  add column prev_billing text,
  add column prev_requested_billing text;

-- -----------------------------------------------------------------------------
-- Precios
-- -----------------------------------------------------------------------------

create function private.plan_price_annual(p_plan public.business_plan)
returns integer
language sql
immutable
set search_path = ''
as $$
  select private.plan_price(p_plan) * 10;
$$;

-- Meses que le quedan a un vencimiento, contando el mes empezado como entero (mínimo 1).
create function private.months_left(p_until timestamptz, p_now timestamptz)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
declare
  n integer := 0;
begin
  while p_now + make_interval(months => n) < p_until loop
    n := n + 1;
  end loop;
  return greatest(n, 1);
end;
$$;

-- Lo que paga un Básico pagado y vigente para pasar al Profesional.
create function private.upgrade_price(p_billing text, p_until timestamptz, p_now timestamptz)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p_billing = 'anual' then
      (round(
        least(private.months_left(p_until, p_now), 12)
        * (private.plan_price_annual('profesional') - private.plan_price_annual('basico'))::numeric / 12
        / 1000
      ) * 1000)::integer
    else private.plan_price('profesional') - private.plan_price('basico')
  end;
$$;

revoke execute on function private.plan_price_annual(public.business_plan) from public, anon, authenticated;
revoke execute on function private.months_left(timestamptz, timestamptz) from public, anon, authenticated;
revoke execute on function private.upgrade_price(text, timestamptz, timestamptz) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Pedir un plan: ahora también mensual o anual.
-- -----------------------------------------------------------------------------

drop function public.request_plan(public.business_plan);

create function public.request_plan(p_plan public.business_plan, p_billing text default 'mensual')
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
  if p_plan is not null and p_billing not in ('mensual', 'anual') then
    raise exception 'invalid_billing' using errcode = 'P0001';
  end if;

  update public.businesses
     set requested_plan = p_plan,
         requested_billing = case when p_plan is null then null else p_billing end,
         plan_requested_at = case when p_plan is null then null else now() end
   where id = v_business_id;
end;
$$;

revoke execute on function public.request_plan(public.business_plan, text) from public, anon;
grant execute on function public.request_plan(public.business_plan, text) to authenticated;

-- -----------------------------------------------------------------------------
-- /admin: confirmar, deshacer, cancelar pedido.
-- -----------------------------------------------------------------------------

create or replace function public.admin_confirm_payment(p_business_id uuid, p_mode text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.businesses%rowtype;
  v_plan public.business_plan;
  v_amount integer;
  v_id uuid;
begin
  perform private.require_platform_admin();

  select * into b from public.businesses where id = p_business_id for update;
  if not found then
    raise exception 'business_not_found' using errcode = 'P0002';
  end if;

  if p_mode in ('mes', 'anual') then
    v_plan := coalesce(b.requested_plan, b.plan);
    v_amount := case when p_mode = 'anual' then private.plan_price_annual(v_plan) else private.plan_price(v_plan) end;
    update public.businesses
       set plan = v_plan,
           access_until = greatest(now(), coalesce(b.access_until, now()))
                          + case when p_mode = 'anual' then interval '12 months' else interval '1 month' end,
           last_paid_at = now(),
           billing = case when p_mode = 'anual' then 'anual' else 'mensual' end,
           requested_plan = null,
           requested_billing = null,
           plan_requested_at = null
     where id = p_business_id;
  elsif p_mode = 'diferencia' then
    -- Solo un Básico que ya pagó, todavía vigente, que pidió el Profesional.
    if b.plan <> 'basico' or b.requested_plan is distinct from 'profesional'
       or b.last_paid_at is null or b.access_until is null or b.access_until <= now() then
      raise exception 'not_eligible' using errcode = 'P0001';
    end if;
    v_plan := 'profesional';
    v_amount := private.upgrade_price(b.billing, b.access_until, now());
    update public.businesses
       set plan = 'profesional',
           last_paid_at = now(),
           requested_plan = null,
           requested_billing = null,
           plan_requested_at = null
     where id = p_business_id;
  else
    raise exception 'invalid_mode' using errcode = 'P0001';
  end if;

  insert into private.platform_payments (
    business_id, business_name, plan, mode, amount, confirmed_by,
    prev_plan, prev_access_until, prev_last_paid_at, prev_requested_plan, prev_plan_requested_at,
    prev_billing, prev_requested_billing
  ) values (
    b.id, b.name, v_plan, p_mode, v_amount, (select auth.uid()),
    b.plan, b.access_until, b.last_paid_at, b.requested_plan, b.plan_requested_at,
    b.billing, b.requested_billing
  ) returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.admin_undo_payment(p_payment_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p private.platform_payments%rowtype;
begin
  perform private.require_platform_admin();

  select * into p from private.platform_payments where id = p_payment_id for update;
  if not found or p.undone_at is not null or p.business_id is null then
    raise exception 'not_undoable' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from private.platform_payments q
     where q.business_id = p.business_id and q.undone_at is null and q.created_at > p.created_at
  ) then
    raise exception 'not_last' using errcode = 'P0001';
  end if;

  update public.businesses
     set plan = p.prev_plan,
         access_until = p.prev_access_until,
         last_paid_at = p.prev_last_paid_at,
         requested_plan = p.prev_requested_plan,
         plan_requested_at = p.prev_plan_requested_at,
         -- Pagos anotados antes del pago anual no guardaban esto: eran mensuales.
         billing = case when p.prev_last_paid_at is null then null else coalesce(p.prev_billing, 'mensual') end,
         requested_billing = case when p.prev_requested_plan is null then null
                                  else coalesce(p.prev_requested_billing, 'mensual') end
   where id = p.business_id;

  update private.platform_payments set undone_at = now() where id = p_payment_id;
end;
$$;

create or replace function public.admin_cancel_request(p_business_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_platform_admin();

  update public.businesses
     set requested_plan = null, requested_billing = null, plan_requested_at = null
   where id = p_business_id;
  if not found then
    raise exception 'business_not_found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.admin_update_business(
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
         requested_billing = case when requested_plan = p_plan then null else requested_billing end,
         plan_requested_at = case when requested_plan = p_plan then null else plan_requested_at end,
         requested_plan = case when requested_plan = p_plan then null else requested_plan end
   where id = p_business_id;
  if not found then
    raise exception 'business_not_found' using errcode = 'P0002';
  end if;
end;
$$;

-- Lista de negocios: también cómo paga y cómo pidió pagar.
drop function public.admin_businesses();

create function public.admin_businesses()
returns table (
  id                 uuid,
  name               text,
  slug               text,
  plan               public.business_plan,
  requested_plan     public.business_plan,
  plan_requested_at  timestamptz,
  access_until       timestamptz,
  last_paid_at       timestamptz,
  created_at         timestamptz,
  owner_name         text,
  owner_email        text,
  owner_phone        text,
  business_whatsapp  text,
  appointments_30d   integer,
  online_30d         integer,
  appointments_total integer,
  services_active    integer,
  last_seen_at       timestamptz,
  billing            text,
  requested_billing  text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_platform_admin();

  return query
  select b.id, b.name, b.slug, b.plan, b.requested_plan, b.plan_requested_at, b.access_until, b.last_paid_at,
         b.created_at, p.full_name, u.email::text, p.phone, b.whatsapp,
         coalesce(a.last_30d, 0), coalesce(a.online_30d, 0), coalesce(a.total, 0),
         coalesce(s.active, 0), seen.at, b.billing, b.requested_billing
    from public.businesses b
    left join lateral (
      select m.user_id
        from public.business_members m
       where m.business_id = b.id and m.role = 'owner' and m.user_id is not null
       order by m.created_at
       limit 1
    ) o on true
    left join public.profiles p on p.id = o.user_id
    left join auth.users u on u.id = o.user_id
    left join lateral (
      select count(*) filter (where ap.created_at > now() - interval '30 days')::integer as last_30d,
             count(*) filter (where ap.created_at > now() - interval '30 days' and ap.source = 'online')::integer as online_30d,
             count(*)::integer as total
        from public.appointments ap
       where ap.business_id = b.id
    ) a on true
    left join lateral (
      select count(*)::integer as active from public.services sv where sv.business_id = b.id and sv.is_active
    ) s on true
    left join lateral (
      select max(greatest(se.updated_at, se.refreshed_at at time zone 'utc', us.last_sign_in_at)) as at
        from public.business_members m
        join auth.users us on us.id = m.user_id
        left join auth.sessions se on se.user_id = m.user_id
       where m.business_id = b.id and m.is_active
    ) seen on true
   order by b.plan_requested_at desc nulls last, b.created_at desc;
end;
$$;

revoke execute on function public.admin_businesses() from public, anon;
grant execute on function public.admin_businesses() to authenticated;
