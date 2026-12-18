-- =============================================================================
-- /admin: uso de cada negocio, para el seguimiento (quién lo usa de verdad y quién lo abandonó).
--
-- admin_businesses suma:
--   appointments_30d / online_30d: turnos cargados (y reservas online) en los últimos 30 días;
--   appointments_total: turnos cargados desde el alta;
--   services_active: servicios activos (si es 0, no terminó de configurarlo);
--   last_seen_at: última vez que alguien del negocio usó la app (sesión renovada o inicio de sesión).
-- =============================================================================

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
  last_seen_at       timestamptz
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
         coalesce(s.active, 0), seen.at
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
