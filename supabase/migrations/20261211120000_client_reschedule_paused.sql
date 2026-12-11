-- =============================================================================
-- "Mi turno": con las reservas online pausadas, el cliente NO puede cambiar el
-- horario desde el link (sí puede confirmar y cancelar). Vuelve a poder cuando
-- el negocio habilita las reservas de nuevo.
-- * client_appointment devuelve can_reschedule (y booking_enabled para explicarlo).
-- * client_reschedule_slots no devuelve horarios si están pausadas.
-- * client_reschedule_appointment falla con 'booking_paused'.
-- =============================================================================

-- Cambia lo que devuelve: hay que borrarla y crearla de nuevo.
drop function public.client_appointment(text);

create function public.client_appointment(p_token text)
returns table (
  token             text,
  status            public.appointment_status,
  day               date,
  start_time        time,
  end_time          time,
  service_name      text,
  price             integer,
  price_type        public.price_type,
  client_name       text,
  business_name     text,
  business_slug     text,
  business_whatsapp text,
  business_address  text,
  business_city     text,
  timezone          text,
  was_rescheduled   boolean,
  client_action     text,
  change_until      timestamptz,
  can_confirm       boolean,
  can_change        boolean,
  booking_enabled   boolean,
  can_reschedule    boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid := private.appointment_by_token(p_token);
begin
  if v_id is null then
    return;
  end if;

  return query
  select a.manage_token,
         a.status,
         (a.starts_at at time zone b.timezone)::date,
         (a.starts_at at time zone b.timezone)::time,
         (a.ends_at at time zone b.timezone)::time,
         a.service_name,
         a.price,
         a.price_type,
         split_part(btrim(c.full_name), ' ', 1),
         b.name,
         b.slug,
         b.whatsapp,
         b.address,
         b.city,
         b.timezone,
         a.manage_token <> p_token,
         a.client_action,
         a.starts_at - make_interval(hours => b.client_change_min_hours),
         a.status = 'pending' and a.starts_at > now(),
         ch.can_change,
         b.booking_enabled,
         ch.can_change and b.booking_enabled
  from public.appointments a
  join public.businesses b on b.id = a.business_id
  join public.clients c on c.id = a.client_id
  cross join lateral (
    select a.status in ('pending', 'confirmed')
           and now() <= a.starts_at - make_interval(hours => b.client_change_min_hours) as can_change
  ) ch
  where a.id = v_id;
end;
$$;

revoke execute on function public.client_appointment(text) from public;
grant execute on function public.client_appointment(text) to anon, authenticated;

-- Horarios libres para cambiar el turno: ninguno si las reservas están pausadas.
create or replace function public.client_reschedule_slots(p_token text, p_from date, p_days integer default 7)
returns table (day date, slot time)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_appt public.appointments%rowtype;
begin
  select * into v_appt from public.appointments where id = private.appointment_by_token(p_token);
  if v_appt.id is null or v_appt.status not in ('pending', 'confirmed') then
    return;
  end if;
  if not exists (select 1 from public.businesses b where b.id = v_appt.business_id and b.booking_enabled) then
    return;
  end if;

  return query
  select s.day, s.slot
  from private.member_free_slots(
    v_appt.business_id, v_appt.member_id,
    (extract(epoch from v_appt.ends_at - v_appt.starts_at) / 60)::integer,
    p_from, p_days, v_appt.id
  ) s;
end;
$$;

-- Cambiar el horario: igual que antes, pero no con las reservas pausadas.
create or replace function public.client_reschedule_appointment(p_token text, p_date date, p_time time)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old      public.appointments%rowtype;
  v_business record;
  v_minutes  integer;
  v_starts   timestamptz;
  v_new_id   uuid := gen_random_uuid();
  v_token    text;
begin
  select * into v_old from public.appointments
  where id = private.appointment_by_token(p_token) for update;
  if v_old.id is null then
    raise exception 'appointment_not_found' using errcode = 'P0001';
  end if;
  if v_old.status not in ('pending', 'confirmed') then
    raise exception 'not_changeable' using errcode = 'P0001';
  end if;

  select b.timezone, b.client_change_min_hours, b.booking_auto_confirm, b.booking_enabled
    into v_business
  from public.businesses b where b.id = v_old.business_id;

  if not v_business.booking_enabled then
    raise exception 'booking_paused' using errcode = 'P0001';
  end if;
  if now() > v_old.starts_at - make_interval(hours => v_business.client_change_min_hours) then
    raise exception 'change_deadline_passed' using errcode = 'P0001';
  end if;

  v_minutes := (extract(epoch from v_old.ends_at - v_old.starts_at) / 60)::integer;
  if not exists (
    select 1 from private.member_free_slots(v_old.business_id, v_old.member_id, v_minutes, p_date, 1, v_old.id) s
    where s.day = p_date and s.slot = p_time
  ) then
    raise exception 'slot_unavailable' using errcode = 'P0001';
  end if;

  v_starts := (p_date + p_time) at time zone v_business.timezone;

  -- Primero se libera el lugar del turno viejo (la FK es diferida), después se crea el nuevo.
  update public.appointments
     set rescheduled_to = v_new_id,
         status_changed_at = now(),
         client_action = 'rescheduled',
         client_action_at = now(),
         client_action_seen_at = null
   where id = v_old.id;

  begin
    insert into public.appointments (
      id, business_id, member_id, client_id, service_id, starts_at, ends_at, status,
      service_name, price, price_type, notes, source
    )
    values (
      v_new_id, v_old.business_id, v_old.member_id, v_old.client_id, v_old.service_id,
      v_starts, v_starts + make_interval(mins => v_minutes),
      (case when v_business.booking_auto_confirm then 'confirmed' else 'pending' end)::public.appointment_status,
      v_old.service_name, v_old.price, v_old.price_type, v_old.notes, v_old.source
    )
    returning manage_token into v_token;
  exception when exclusion_violation then
    raise exception 'slot_taken' using errcode = 'P0001';
  end;

  return v_token;
end;
$$;
