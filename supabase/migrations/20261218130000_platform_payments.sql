-- =============================================================================
-- Historial de pagos de TurnoPy (pantalla /admin).
--
-- Cada "Confirmar pago" / "Registrar pago" queda anotado con el monto y cómo estaba el negocio antes,
-- para ver lo cobrado por mes y poder deshacer una confirmación hecha por error (solo la última de cada negocio).
-- Precios: igual que PLAN_PRICE_GS en frontend/src/lib/plans.ts (Empresa no tiene precio fijo: monto null).
-- =============================================================================

create table private.platform_payments (
  id                 uuid primary key default gen_random_uuid(),
  business_id        uuid references public.businesses (id) on delete set null,
  business_name      text not null,
  plan               public.business_plan not null,
  mode               text not null check (mode in ('mes', 'diferencia')),
  amount             integer check (amount >= 0),
  confirmed_by       uuid references auth.users (id) on delete set null,
  created_at         timestamptz not null default now(),
  undone_at          timestamptz,
  -- Cómo estaba el negocio antes (para deshacer).
  prev_plan              public.business_plan not null,
  prev_access_until      timestamptz,
  prev_last_paid_at      timestamptz,
  prev_requested_plan    public.business_plan,
  prev_plan_requested_at timestamptz
);

create index platform_payments_business_idx on private.platform_payments (business_id, created_at desc);
create index platform_payments_created_idx on private.platform_payments (created_at desc);

alter table private.platform_payments enable row level security;
revoke all on private.platform_payments from public, anon, authenticated;

comment on table private.platform_payments is 'Pagos confirmados por TurnoPy en /admin (historial, ingresos por mes, deshacer).';

create function private.plan_price(p_plan public.business_plan)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_plan when 'basico' then 89000 when 'profesional' then 159000 end;
$$;

revoke execute on function private.plan_price(public.business_plan) from public, anon, authenticated;

-- Ahora también anota el pago (y devuelve su id).
drop function public.admin_confirm_payment(uuid, text);

create function public.admin_confirm_payment(p_business_id uuid, p_mode text)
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

  if p_mode = 'mes' then
    v_plan := coalesce(b.requested_plan, b.plan);
    v_amount := private.plan_price(v_plan);
    update public.businesses
       set plan = v_plan,
           access_until = greatest(now(), coalesce(b.access_until, now())) + interval '1 month',
           last_paid_at = now(),
           requested_plan = null,
           plan_requested_at = null
     where id = p_business_id;
  elsif p_mode = 'diferencia' then
    -- Solo un Básico que ya pagó, todavía vigente, que pidió el Profesional.
    if b.plan <> 'basico' or b.requested_plan is distinct from 'profesional'
       or b.last_paid_at is null or b.access_until is null or b.access_until <= now() then
      raise exception 'not_eligible' using errcode = 'P0001';
    end if;
    v_plan := 'profesional';
    v_amount := private.plan_price('profesional') - private.plan_price('basico');
    update public.businesses
       set plan = 'profesional',
           last_paid_at = now(),
           requested_plan = null,
           plan_requested_at = null
     where id = p_business_id;
  else
    raise exception 'invalid_mode' using errcode = 'P0001';
  end if;

  insert into private.platform_payments (
    business_id, business_name, plan, mode, amount, confirmed_by,
    prev_plan, prev_access_until, prev_last_paid_at, prev_requested_plan, prev_plan_requested_at
  ) values (
    b.id, b.name, v_plan, p_mode, v_amount, (select auth.uid()),
    b.plan, b.access_until, b.last_paid_at, b.requested_plan, b.plan_requested_at
  ) returning id into v_id;

  return v_id;
end;
$$;

-- Historial, del más nuevo al más viejo. can_undo: es el último pago (no deshecho) de ese negocio.
create function public.admin_payments()
returns table (
  id            uuid,
  business_id   uuid,
  business_name text,
  slug          text,
  plan          public.business_plan,
  mode          text,
  amount        integer,
  created_at    timestamptz,
  undone_at     timestamptz,
  can_undo      boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_platform_admin();

  return query
  select p.id, p.business_id, coalesce(b.name, p.business_name), b.slug, p.plan, p.mode, p.amount,
         p.created_at, p.undone_at,
         (p.undone_at is null and b.id is not null and not exists (
            select 1 from private.platform_payments q
             where q.business_id = p.business_id and q.undone_at is null and q.created_at > p.created_at
         ))
    from private.platform_payments p
    left join public.businesses b on b.id = p.business_id
   order by p.created_at desc;
end;
$$;

-- Deshacer un pago confirmado por error: el negocio vuelve a como estaba (con su pedido pendiente, si tenía).
create function public.admin_undo_payment(p_payment_id uuid)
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
         plan_requested_at = p.prev_plan_requested_at
   where id = p.business_id;

  update private.platform_payments set undone_at = now() where id = p_payment_id;
end;
$$;

revoke execute on function public.admin_confirm_payment(uuid, text) from public, anon;
revoke execute on function public.admin_payments() from public, anon;
revoke execute on function public.admin_undo_payment(uuid) from public, anon;
grant execute on function public.admin_confirm_payment(uuid, text) to authenticated;
grant execute on function public.admin_payments() to authenticated;
grant execute on function public.admin_undo_payment(uuid) to authenticated;
