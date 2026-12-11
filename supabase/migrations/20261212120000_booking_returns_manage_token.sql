-- =============================================================================
-- Reserva online: book_appointment también devuelve el código del link
-- "Mi turno" (manage_token), para que la pantalla "¡Listo!" muestre el botón
-- "Ver mi turno" (confirmar, cambiar o cancelar sin escribirle al negocio).
-- Mismas reglas que antes; solo se agrega la columna manage_token al resultado.
-- =============================================================================

-- Cambia lo que devuelve: hay que borrarla y crearla de nuevo.
drop function public.book_appointment(text, uuid, date, time, text, text, text, text);

create function public.book_appointment(
  p_slug       text,
  p_service_id uuid,
  p_date       date,
  p_time       time,
  p_name       text,
  p_phone      text,
  p_notes      text default null,
  p_honeypot   text default null
)
returns table (
  appointment_id uuid,
  status public.appointment_status,
  service_name text,
  duration_minutes integer,
  price integer,
  price_type public.price_type,
  manage_token text
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_business  record;
  v_service   record;
  v_member    uuid;
  v_key       text;
  v_client_id uuid;
  v_starts    timestamptz;
  v_status    public.appointment_status;
  v_id        uuid;
  v_token     text;
begin
  -- Campo trampa: los humanos no lo ven, los bots lo completan.
  if coalesce(btrim(p_honeypot), '') <> '' then
    raise exception 'bot' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 2 and 80 then
    raise exception 'invalid_name' using errcode = 'P0001';
  end if;
  v_key := private.phone_key(p_phone);
  if v_key is null or char_length(v_key) not between 8 and 15 then
    raise exception 'invalid_phone' using errcode = 'P0001';
  end if;
  if char_length(coalesce(p_notes, '')) > 300 then
    raise exception 'invalid_notes' using errcode = 'P0001';
  end if;

  select b.id, b.timezone, b.booking_enabled, b.booking_auto_confirm
    into v_business
  from public.businesses b
  where b.slug = lower(btrim(p_slug));
  if v_business.id is null or not v_business.booking_enabled then
    raise exception 'booking_disabled' using errcode = 'P0001';
  end if;

  select s.id, s.name, s.duration_minutes, s.price, s.price_type
    into v_service
  from public.services s
  where s.id = p_service_id and s.business_id = v_business.id and s.is_active;
  if v_service.id is null then
    raise exception 'service_unavailable' using errcode = 'P0001';
  end if;

  -- Mismas reglas que la página: el horario tiene que estar entre los libres.
  if not exists (
    select 1 from public.public_availability(p_slug, p_service_id, p_date, 1) av
    where av.day = p_date and av.slot = p_time
  ) then
    raise exception 'slot_unavailable' using errcode = 'P0001';
  end if;

  v_member := private.booking_member(v_business.id);

  -- Cliente: si el celular ya existe en el negocio se usa ese; si no, se crea.
  select c.id into v_client_id
  from public.clients c
  where c.business_id = v_business.id and c.phone_key = v_key;
  if v_client_id is null then
    insert into public.clients (business_id, full_name, phone)
    values (v_business.id, btrim(p_name), btrim(p_phone))
    returning id into v_client_id;
  end if;

  -- Límite anti-abuso: hasta 3 reservas online futuras activas por cliente.
  if (
    select count(*) from public.appointments a
    where a.client_id = v_client_id and a.source = 'online'
      and a.status in ('pending', 'confirmed', 'in_progress') and a.rescheduled_to is null
      and a.starts_at > now()
  ) >= 3 then
    raise exception 'too_many_bookings' using errcode = 'P0001';
  end if;

  v_starts := (p_date + p_time) at time zone v_business.timezone;
  v_status := case when v_business.booking_auto_confirm then 'confirmed' else 'pending' end;

  begin
    insert into public.appointments (
      business_id, member_id, client_id, service_id, starts_at, ends_at, status,
      service_name, price, price_type, notes, source
    )
    values (
      v_business.id, v_member, v_client_id, v_service.id,
      v_starts, v_starts + make_interval(mins => v_service.duration_minutes), v_status,
      v_service.name, v_service.price, v_service.price_type, nullif(btrim(p_notes), ''), 'online'
    )
    returning id, appointments.manage_token into v_id, v_token;
  exception when exclusion_violation then
    -- Otra persona reservó ese horario en el mismo momento.
    raise exception 'slot_taken' using errcode = 'P0001';
  end;

  return query select v_id, v_status, v_service.name, v_service.duration_minutes, v_service.price, v_service.price_type, v_token;
end;
$$;


revoke execute on function public.book_appointment(text, uuid, date, time, text, text, text, text) from public;
grant execute on function public.book_appointment(text, uuid, date, time, text, text, text, text) to anon, authenticated;
