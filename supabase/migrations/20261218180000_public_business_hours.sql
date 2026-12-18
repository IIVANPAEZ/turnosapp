-- =============================================================================
-- Horario de atención en la página de reservas ("Abierto ahora · hasta las 20:00"
-- y la semana con sus horas). Público: solo horas y días cerrados, nunca personas
-- ni el motivo de un bloqueo.
--  - hours: franjas semanales de los profesionales activos (sin repetir); la app las une.
--  - closed: bloqueos de todo el negocio (feriados, vacaciones) de los próximos 8 días.
-- =============================================================================

create function public.public_business_hours(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'hours', coalesce((
      select jsonb_agg(
               jsonb_build_object('weekday', w.weekday, 'start', to_char(w.start_time, 'HH24:MI'), 'end', to_char(w.end_time, 'HH24:MI'))
               order by w.weekday, w.start_time)
      from (
        select distinct wh.weekday, wh.start_time, wh.end_time
        from public.working_hours wh
        join public.business_members m on m.id = wh.member_id and m.is_active
        where wh.business_id = b.id
      ) w
    ), '[]'::jsonb),
    'closed', coalesce((
      select jsonb_agg(jsonb_build_object('from', t.starts_at, 'to', t.ends_at) order by t.starts_at)
      from public.time_off t
      where t.business_id = b.id
        and t.member_id is null
        and t.ends_at > now()
        and t.starts_at < now() + interval '8 days'
    ), '[]'::jsonb)
  )
  from public.businesses b
  where b.slug = lower(btrim(p_slug));
$$;

revoke execute on function public.public_business_hours(text) from public;
grant execute on function public.public_business_hours(text) to anon, authenticated;
