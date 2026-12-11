-- =============================================================================
-- "Mi turno": link para que el cliente confirme, cancele o cambie su turno
--
-- * Cada turno tiene un código secreto (manage_token) para su link /t/<código>.
--   Si el turno se reprograma, el link viejo lleva al turno nuevo.
-- * Cada negocio elige hasta cuántas horas antes el cliente puede cancelar o
--   cambiar el horario (2, 12 o 24). Confirmar se puede hasta que empieza.
-- * Se guarda qué hizo el cliente y cuándo, para avisarle al negocio.
-- * Cada negocio puede escribir sus propios mensajes de WhatsApp
--   (null = el texto de TurnoPy). El link lo agrega siempre la app.
-- Las funciones públicas solo funcionan con el código: no exponen otros turnos.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- Negocio: límite para cambios y mensajes propios
-- -----------------------------------------------------------------------------
alter table public.businesses
  add column client_change_min_hours integer not null default 12
    check (client_change_min_hours in (2, 12, 24)),
  add column message_confirmation text check (char_length(message_confirmation) <= 500),
  add column message_reminder     text check (char_length(message_reminder) <= 500),
  add column message_rescheduled  text check (char_length(message_rescheduled) <= 500),
  add column message_cancelled    text check (char_length(message_cancelled) <= 500);

grant update (client_change_min_hours, message_confirmation, message_reminder, message_rescheduled, message_cancelled)
  on public.businesses to authenticated;

-- -----------------------------------------------------------------------------
-- Turnos: código del link y lo que hizo el cliente
-- -----------------------------------------------------------------------------
-- 18 bytes al azar en base64url = 24 caracteres (imposible de adivinar).
create function private.new_manage_token()
returns text
language sql
volatile
set search_path = ''
as $$
  select replace(replace(rtrim(encode(extensions.gen_random_bytes(18), 'base64'), '='), '+', '-'), '/', '_');
$$;

-- El default lo ejecuta quien inserta (el profesional o book_appointment).
revoke execute on function private.new_manage_token() from public, anon;
grant execute on function private.new_manage_token() to authenticated;

alter table public.appointments
  add column manage_token text,
  add column client_action text check (client_action in ('confirmed', 'cancelled', 'rescheduled')),
  add column client_action_at timestamptz,
  -- El negocio vio el aviso (se marca desde el panel).
  add column client_action_seen_at timestamptz;

update public.appointments set manage_token = private.new_manage_token() where manage_token is null;

alter table public.appointments
  alter column manage_token set default private.new_manage_token(),
  alter column manage_token set not null,
  add constraint appointments_manage_token_key unique (manage_token);

grant update (client_action_seen_at) on public.appointments to authenticated;

-- -----------------------------------------------------------------------------
-- Ayudantes privados
-- -----------------------------------------------------------------------------

-- Turno vigente de un link: sigue las reprogramaciones hasta el último.
create function private.appointment_by_token(p_token text)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id   uuid;
  v_next uuid;
  i      integer := 0;
begin
  if p_token is null or char_length(p_token) <> 24 then
    return null;
  end if;

  select a.id, a.rescheduled_to into v_id, v_next
  from public.appointments a where a.manage_token = p_token;

  while v_next is not null and i < 20 loop
    v_id := v_next;
    select a.rescheduled_to into v_next from public.appointments a where a.id = v_id;
    i := i + 1;
  end loop;

  return v_id;
end;
$$;

-- Horarios libres de un profesional (mismas reglas que la página de reservas),
-- sin contar el turno p_exclude (el que se está cambiando).
create function private.member_free_slots(
  p_business_id uuid,
  p_member_id   uuid,
  p_duration    integer,
  p_from        date,
  p_days        integer,
  p_exclude     uuid
)
returns table (day date, slot time)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_business record;
  v_today    date;
  v_from     date;
  v_to       date;
  v_earliest timestamptz;
begin
  select b.id, b.timezone, b.booking_min_notice_minutes, b.booking_max_days
    into v_business
  from public.businesses b where b.id = p_business_id;
  if v_business.id is null then
    return;
  end if;

  v_today    := (now() at time zone v_business.timezone)::date;
  v_from     := greatest(coalesce(p_from, v_today), v_today);
  v_to       := least(v_from + least(greatest(coalesce(p_days, 7), 1), 31) - 1, v_today + v_business.booking_max_days);
  v_earliest := now() + make_interval(mins => v_business.booking_min_notice_minutes);

  if v_to < v_from then
    return;
  end if;

  return query
  with days as (
    select gs::date as d from generate_series(v_from, v_to, interval '1 day') as gs
  ),
  candidates as (
    select days.d,
           days.d + wh.start_time + make_interval(mins => k * 15) as local_start
    from days
    join public.working_hours wh
      on wh.member_id = p_member_id and wh.weekday = extract(isodow from days.d)
    cross join lateral generate_series(
      0,
      floor((extract(epoch from (wh.end_time - wh.start_time)) / 60 - p_duration) / 15)::integer
    ) as k
  ),
  ranged as (
    select c.d, c.local_start,
           tstzrange(c.local_start at time zone v_business.timezone,
                     (c.local_start at time zone v_business.timezone) + make_interval(mins => p_duration)) as r
    from candidates c
  )
  select ranged.d, ranged.local_start::time
  from ranged
  where lower(ranged.r) >= v_earliest
    and not exists (
      select 1 from public.appointments a
      where a.member_id = p_member_id
        and a.id is distinct from p_exclude
        and a.status in ('pending', 'confirmed', 'in_progress', 'completed')
        and a.rescheduled_to is null
        and tstzrange(a.starts_at, a.ends_at) && ranged.r
    )
    and not exists (
      select 1 from public.time_off t
      where t.business_id = v_business.id
        and (t.member_id is null or t.member_id = p_member_id)
        and tstzrange(t.starts_at, t.ends_at) && ranged.r
    )
  order by 1, 2;
end;
$$;

revoke execute on function private.appointment_by_token(text) from public, anon, authenticated;
revoke execute on function private.member_free_slots(uuid, uuid, integer, date, integer, uuid) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Funciones públicas (con el código del link, sin sesión)
-- Errores (errcode P0001, el mensaje dice cuál):
--   appointment_not_found · not_changeable · change_deadline_passed ·
--   slot_unavailable · slot_taken
-- -----------------------------------------------------------------------------

-- Lo que ve el cliente en /t/<código>.
create function public.client_appointment(p_token text)
returns table (
  token            text,
  status           public.appointment_status,
  day              date,
  start_time       time,
  end_time         time,
  service_name     text,
  price            integer,
  price_type       public.price_type,
  client_name      text,
  business_name    text,
  business_slug    text,
  business_whatsapp text,
  business_address text,
  business_city    text,
  timezone         text,
  was_rescheduled  boolean,
  client_action    text,
  change_until     timestamptz,
  can_confirm      boolean,
  can_change       boolean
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
         a.status in ('pending', 'confirmed') and now() <= a.starts_at - make_interval(hours => b.client_change_min_hours)
  from public.appointments a
  join public.businesses b on b.id = a.business_id
  join public.clients c on c.id = a.client_id
  where a.id = v_id;
end;
$$;

-- "Confirmo que voy": por confirmar → confirmado (hasta que empieza).
create function public.client_confirm_appointment(p_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_appt public.appointments%rowtype;
begin
  select * into v_appt from public.appointments
  where id = private.appointment_by_token(p_token) for update;
  if v_appt.id is null then
    raise exception 'appointment_not_found' using errcode = 'P0001';
  end if;
  if v_appt.status not in ('pending', 'confirmed') or v_appt.starts_at <= now() then
    raise exception 'not_changeable' using errcode = 'P0001';
  end if;

  update public.appointments
     set status = 'confirmed',
         status_changed_at = case when status = 'pending' then now() else status_changed_at end,
         client_action = 'confirmed',
         client_action_at = now(),
         client_action_seen_at = null
   where id = v_appt.id;
end;
$$;

-- Cancelar desde el link (dentro del límite del negocio).
create function public.client_cancel_appointment(p_token text, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_appt  public.appointments%rowtype;
  v_hours integer;
begin
  select * into v_appt from public.appointments
  where id = private.appointment_by_token(p_token) for update;
  if v_appt.id is null then
    raise exception 'appointment_not_found' using errcode = 'P0001';
  end if;
  if v_appt.status not in ('pending', 'confirmed') then
    raise exception 'not_changeable' using errcode = 'P0001';
  end if;

  select b.client_change_min_hours into v_hours from public.businesses b where b.id = v_appt.business_id;
  if now() > v_appt.starts_at - make_interval(hours => v_hours) then
    raise exception 'change_deadline_passed' using errcode = 'P0001';
  end if;

  update public.appointments
     set status = 'cancelled',
         status_changed_at = now(),
         cancel_reason = left(nullif(btrim(p_reason), ''), 120),
         client_action = 'cancelled',
         client_action_at = now(),
         client_action_seen_at = null
   where id = v_appt.id;
end;
$$;

-- Horarios libres para cambiar el turno (mismo profesional y duración).
create function public.client_reschedule_slots(p_token text, p_from date, p_days integer default 7)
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

  return query
  select s.day, s.slot
  from private.member_free_slots(
    v_appt.business_id, v_appt.member_id,
    (extract(epoch from v_appt.ends_at - v_appt.starts_at) / 60)::integer,
    p_from, p_days, v_appt.id
  ) s;
end;
$$;

-- Cambiar el horario: crea el turno nuevo (mismo precio) y marca el viejo.
-- El turno nuevo queda confirmado o por confirmar según "Reservas online".
-- Devuelve el código del turno nuevo.
create function public.client_reschedule_appointment(p_token text, p_date date, p_time time)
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

  select b.timezone, b.client_change_min_hours, b.booking_auto_confirm
    into v_business
  from public.businesses b where b.id = v_old.business_id;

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

revoke execute on function public.client_appointment(text) from public;
revoke execute on function public.client_confirm_appointment(text) from public;
revoke execute on function public.client_cancel_appointment(text, text) from public;
revoke execute on function public.client_reschedule_slots(text, date, integer) from public;
revoke execute on function public.client_reschedule_appointment(text, date, time) from public;

grant execute on function public.client_appointment(text) to anon, authenticated;
grant execute on function public.client_confirm_appointment(text) to anon, authenticated;
grant execute on function public.client_cancel_appointment(text, text) to anon, authenticated;
grant execute on function public.client_reschedule_slots(text, date, integer) to anon, authenticated;
grant execute on function public.client_reschedule_appointment(text, date, time) to anon, authenticated;
