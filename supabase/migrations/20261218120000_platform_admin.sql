-- =============================================================================
-- Administración de TurnoPy (pantalla /admin): confirmar pagos y extender la prueba sin SQL.
--
-- Quién es administrador: private.platform_admins (no se lee desde la API). Se carga a mano:
--   insert into private.platform_admins (user_id) values ('<uuid del usuario>');
--
-- businesses.last_paid_at: cuándo se confirmó el último pago. null = nunca pagó (prueba gratis).
-- Reemplaza la estimación por fechas que usaba el frontend para saber si es prueba.
--
-- Cómo se confirma un pago (admin_confirm_payment):
--   'mes'        → plan pedido (o el actual, si renueva) + 1 mes desde el vencimiento (o desde hoy si ya venció).
--   'diferencia' → Básico pagado que pasa a Profesional: paga solo la diferencia y mantiene su vencimiento.
-- =============================================================================

alter table public.businesses add column last_paid_at timestamptz;

comment on column public.businesses.last_paid_at is
  'Último pago confirmado por TurnoPy (null = nunca pagó: está o estuvo en la prueba gratis).';

create table private.platform_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table private.platform_admins enable row level security;
revoke all on private.platform_admins from public, anon, authenticated;

comment on table private.platform_admins is 'Usuarios que administran TurnoPy (pantalla /admin). Se cargan a mano.';

create function private.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from private.platform_admins a where a.user_id = (select auth.uid()));
$$;

create function private.require_platform_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
end;
$$;

-- Todos los negocios con su dueño. Primero los que esperan la confirmación de un pago.
create function public.admin_businesses()
returns table (
  id                uuid,
  name              text,
  slug              text,
  plan              public.business_plan,
  requested_plan    public.business_plan,
  plan_requested_at timestamptz,
  access_until      timestamptz,
  last_paid_at      timestamptz,
  created_at        timestamptz,
  owner_name        text,
  owner_email       text,
  owner_phone       text,
  business_whatsapp text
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
         b.created_at, p.full_name, u.email::text, p.phone, b.whatsapp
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
   order by b.plan_requested_at desc nulls last, b.created_at desc;
end;
$$;

create function public.admin_confirm_payment(p_business_id uuid, p_mode text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.businesses%rowtype;
begin
  perform private.require_platform_admin();

  select * into b from public.businesses where id = p_business_id for update;
  if not found then
    raise exception 'business_not_found' using errcode = 'P0002';
  end if;

  if p_mode = 'mes' then
    update public.businesses
       set plan = coalesce(b.requested_plan, b.plan),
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
    update public.businesses
       set plan = 'profesional',
           last_paid_at = now(),
           requested_plan = null,
           plan_requested_at = null
     where id = p_business_id;
  else
    raise exception 'invalid_mode' using errcode = 'P0001';
  end if;
end;
$$;

-- Más días de prueba (o de plan): desde el vencimiento, o desde hoy si ya venció.
create function public.admin_extend_access(p_business_id uuid, p_days integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_platform_admin();

  if p_days is null or p_days < 1 or p_days > 90 then
    raise exception 'invalid_days' using errcode = 'P0001';
  end if;

  update public.businesses
     set access_until = greatest(now(), access_until) + make_interval(days => p_days)
   where id = p_business_id and access_until is not null;

  if not found then
    raise exception 'no_expiry' using errcode = 'P0001';
  end if;
end;
$$;

revoke execute on function private.is_platform_admin() from public, anon, authenticated;
revoke execute on function private.require_platform_admin() from public, anon, authenticated;
revoke execute on function public.admin_businesses() from public, anon;
revoke execute on function public.admin_confirm_payment(uuid, text) from public, anon;
revoke execute on function public.admin_extend_access(uuid, integer) from public, anon;
grant execute on function public.admin_businesses() to authenticated;
grant execute on function public.admin_confirm_payment(uuid, text) to authenticated;
grant execute on function public.admin_extend_access(uuid, integer) to authenticated;
