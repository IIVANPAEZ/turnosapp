"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentBusiness, requireAccess } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { getAgenda } from "./data";
import { localParts, shortDayLabel, todayYMD } from "@/lib/time/zone";
import { START_EARLY_MINUTES } from "@/lib/appointments/status";
import { planFeatures } from "@/lib/plans";
import { formatPYG } from "@/lib/format";
import { VISIT_NOTES_MAX, PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/clients/schemas";

export type ClientOption = { id: string; name: string; phone: string | null };

async function requireCurrent() {
  const current = await getCurrentBusiness();
  if (!current) redirect("/login?next=/dashboard/agenda");
  requireAccess(current);
  return current;
}

/** Busca clientes del negocio por nombre o celular (hasta 6). */
export async function searchClients(query: string): Promise<ClientOption[]> {
  const current = await requireCurrent();
  // Se quitan caracteres que tienen significado en el filtro de PostgREST.
  const text = query.replace(/[,()%*\\]/g, " ").trim();
  if (text.length < 2) return [];
  const digits = text.replace(/\D/g, "");

  const supabase = await createClient();
  let request = supabase
    .from("clients")
    .select("id, full_name, phone")
    .eq("business_id", current.business.id)
    .order("full_name")
    .limit(6);
  request =
    digits.length >= 3
      ? request.or(`full_name.ilike.%${text}%,phone_key.like.%${digits}%`)
      : request.ilike("full_name", `%${text}%`);

  const { data, error } = await request;
  if (error) {
    console.error("[agenda] searchClients:", error.code, error.message);
    return [];
  }
  return data.map((c) => ({ id: c.id, name: c.full_name, phone: c.phone }));
}

export type DayAvailability = {
  date: string;
  isPast: boolean;
  /** Minutos actuales si es hoy (para no sugerir horarios que ya pasaron). */
  nowMinutes: number | null;
  hours: { start: string; end: string }[];
  blocks: { startMin: number; endMin: number; label: string }[];
  /** Turnos del profesional actual que ocupan lugar ese día. */
  busy: { startMin: number; endMin: number; label: string }[];
};

/**
 * Lo necesario para calcular los horarios libres de un día del profesional actual.
 * `excludeId`: turno a ignorar (al reprogramar, su propio horario cuenta como libre).
 */
export async function getDayAvailability(date: string, excludeId?: string): Promise<DayAvailability | null> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const current = await requireCurrent();
  const tz = current.business.timezone;
  const [day] = await getAgenda(date, 1);
  if (!day) return null;
  const today = todayYMD(tz);

  return {
    date,
    isPast: date < today,
    nowMinutes: date === today ? localParts(new Date(), tz).minutes : null,
    hours: day.hours,
    blocks: day.blocks.map((b) => ({ startMin: b.startMin, endMin: b.endMin, label: b.label })),
    busy: day.appointments
      .filter((a) => a.memberId === current.member.id && a.id !== excludeId)
      .map((a) => ({ startMin: a.startMin, endMin: a.endMin, label: `${a.clientName} (${a.start}–${a.end})` })),
  };
}

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

const createSchema = z.object({
  client: z.union([
    z.object({ id: z.uuid() }),
    z.object({
      name: z.string().trim().min(2, { error: "Ingresá el nombre del cliente" }).max(80),
      phone: z
        .string()
        .trim()
        .max(30)
        .regex(/^[0-9+\s()-]*$/, { error: "Solo números, espacios y + ( ) -" }),
    }),
  ]),
  serviceId: z.uuid({ error: "Elegí un servicio" }),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time,
  durationMinutes: z.number().int().min(5).max(480).refine((v) => v % 5 === 0),
  notes: z.string().trim().max(300),
  status: z.enum(["confirmed", "pending"]),
});

export type CreateAppointmentInput = z.input<typeof createSchema>;

export type CreateAppointmentResult =
  | { ok: true; id: string; message: string }
  | {
      ok: false;
      error: string;
      field?: "client" | "phone" | "time" | "service";
      /** Si el celular ya existía: ese cliente, para ofrecer usarlo. */
      existingClient?: ClientOption;
      /** Si el cliente nuevo se creó pero el turno falló: para no volver a crearlo. */
      createdClient?: ClientOption;
    };

/** Crea un turno (y el cliente, si es nuevo) para el profesional actual. */
export async function createAppointment(input: CreateAppointmentInput): Promise<CreateAppointmentResult> {
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisá los datos del turno." };
  }
  const v = parsed.data;
  const current = await requireCurrent();
  const supabase = await createClient();

  // 1) Cliente: existente o nuevo.
  let clientId: string;
  let clientName: string;
  let createdClient: ClientOption | undefined;
  if ("id" in v.client) {
    const { data } = await supabase.from("clients").select("id, full_name").eq("id", v.client.id).maybeSingle();
    if (!data) return { ok: false, field: "client", error: "No encontramos ese cliente." };
    clientId = data.id;
    clientName = data.full_name;
  } else {
    const { data, error } = await supabase
      .from("clients")
      .insert({ business_id: current.business.id, full_name: v.client.name, phone: v.client.phone || null })
      .select("id, full_name, phone")
      .single();
    if (error) {
      if (error.code === "23505" && v.client.phone) {
        // El celular ya está cargado: buscamos ese cliente para ofrecerlo.
        const digits = v.client.phone.replace(/\D/g, "");
        const key = digits.startsWith("595") ? `0${digits.slice(3)}` : digits;
        const { data: existing } = await supabase
          .from("clients")
          .select("id, full_name, phone")
          .eq("business_id", current.business.id)
          .eq("phone_key", key)
          .maybeSingle();
        return {
          ok: false,
          field: "phone",
          error: existing ? `Ya tenés a ${existing.full_name} con ese celular.` : "Ya existe un cliente con ese celular.",
          existingClient: existing ? { id: existing.id, name: existing.full_name, phone: existing.phone } : undefined,
        };
      }
      console.error("[agenda] crear cliente:", error.code, error.message);
      return { ok: false, field: "client", error: "No pudimos guardar el cliente. Probá de nuevo." };
    }
    clientId = data.id;
    clientName = data.full_name;
    createdClient = { id: data.id, name: data.full_name, phone: data.phone };
  }

  // 2) Turno.
  const { data: id, error } = await supabase.rpc("create_appointment", {
    p_member_id: current.member.id,
    p_client_id: clientId,
    p_service_id: v.serviceId,
    p_date: v.date,
    p_time: v.time,
    p_duration_minutes: v.durationMinutes,
    p_notes: v.notes || undefined,
    p_status: v.status,
  });

  if (error) {
    if (error.code === "23P01") {
      // Con qué turno se pisa (para decirlo con nombre y horario).
      const availability = await getDayAvailability(v.date);
      const start = Number(v.time.slice(0, 2)) * 60 + Number(v.time.slice(3, 5));
      const end = start + v.durationMinutes;
      const clash = availability?.busy.find((b) => b.startMin < end && start < b.endMin);
      return {
        ok: false,
        field: "time",
        error: clash ? `Se pisa con ${clash.label}. Elegí otro horario.` : "Ese horario se pisa con otro turno.",
        createdClient,
      };
    }
    if (error.code === "P0002") return { ok: false, field: "service", error: "No encontramos ese servicio.", createdClient };
    console.error("[agenda] create_appointment:", error.code, error.message);
    return { ok: false, error: "No pudimos guardar el turno. Probá de nuevo.", createdClient };
  }

  revalidatePath("/dashboard", "layout");
  return {
    ok: true,
    id: id as string,
    message: `Turno cargado · ${shortDayLabel(v.date)}, ${v.time} · ${clientName}`,
  };
}

export type AppointmentActionResult = { ok: true; message: string; newId?: string; newDate?: string } | { ok: false; error: string };

/** Busca el turno del negocio que ocupa [inicio, fin) de un día, para nombrarlo en los errores. */
async function clashLabel(date: string, startMin: number, endMin: number, excludeId?: string) {
  const day = await getDayAvailability(date, excludeId);
  return day?.busy.find((b) => b.startMin < endMin && startMin < b.endMin)?.label ?? null;
}

/** Datos mínimos de un turno (y verificación de que es del negocio actual). */
async function loadAppointment(id: string) {
  const current = await requireCurrent();
  const supabase = await createClient();
  const { data } = await supabase
    .from("appointments")
    .select("id, starts_at, ends_at, status, rescheduled_to")
    .eq("id", id)
    .eq("business_id", current.business.id)
    .maybeSingle();
  return { current, supabase, appt: data };
}

const STATUS_DONE: Record<string, string> = {
  confirmed: "Turno confirmado.",
  in_progress: "Turno iniciado.",
  completed: "Turno finalizado.",
  no_show: "Marcado como “No vino”.",
  cancelled: "Turno cancelado.",
  pending: "Turno marcado como “Por confirmar”.",
};

/** Confirmar, finalizar, no vino, cancelar o deshacer (volver a confirmado). */
export async function setAppointmentStatus(
  id: string,
  status: "pending" | "confirmed" | "in_progress" | "no_show" | "cancelled",
  cancelReason?: string,
): Promise<AppointmentActionResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Turno inválido." };
  const { current, supabase, appt } = await loadAppointment(id);
  if (!appt) return { ok: false, error: "No encontramos ese turno." };
  if (appt.rescheduled_to) return { ok: false, error: "Este turno fue reprogramado: cambiá el turno nuevo." };

  const startsIn = (new Date(appt.starts_at).getTime() - Date.now()) / 60_000;
  // "No vino" solo desde la hora de inicio; "Iniciar" hasta una hora antes (el cliente llegó antes).
  if (status === "no_show" && startsIn > 0) return { ok: false, error: "Todavía no llegó la hora de este turno." };
  if (status === "in_progress" && startsIn > START_EARLY_MINUTES) {
    return { ok: false, error: `Se puede iniciar desde ${START_EARLY_MINUTES} minutos antes de la hora del turno.` };
  }
  // Deshacer un turno finalizado y cobrado: primero hay que anular el cobro.
  if (appt.status === "completed") {
    const { count } = await supabase
      .from("payments")
      .select("id", { count: "exact", head: true })
      .eq("appointment_id", id)
      .is("voided_at", null);
    if (count) return { ok: false, error: "Este turno ya está cobrado: primero anulá el cobro." };
  }

  const { error } = await supabase.rpc("set_appointment_status", {
    p_appointment_id: id,
    p_status: status,
    p_cancel_reason: status === "cancelled" ? (cancelReason?.trim().slice(0, 120) || undefined) : undefined,
  });
  if (error) {
    if (error.code === "23P01") {
      // Al deshacer, el lugar ya lo ocupa otro turno.
      const tz = current.business.timezone;
      const s = localParts(new Date(appt.starts_at), tz);
      const e = localParts(new Date(appt.ends_at), tz);
      const who = await clashLabel(s.ymd, s.minutes, e.ymd === s.ymd ? e.minutes : 24 * 60, id);
      return { ok: false, error: who ? `Ese horario ahora lo ocupa ${who}.` : "Ese horario ahora está ocupado por otro turno." };
    }
    console.error("[agenda] set_appointment_status:", error.code, error.message);
    return { ok: false, error: "No pudimos cambiar el turno. Probá de nuevo." };
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: STATUS_DONE[status] };
}

/** Mueve el turno a otra fecha y hora (crea el nuevo y marca el viejo, todo junto). */
export async function rescheduleAppointment(id: string, date: string, time: string): Promise<AppointmentActionResult> {
  if (!z.uuid().safeParse(id).success || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return { ok: false, error: "Revisá la fecha y la hora." };
  }
  const { supabase, appt } = await loadAppointment(id);
  if (!appt) return { ok: false, error: "No encontramos ese turno." };

  const { data: newId, error } = await supabase.rpc("reschedule_appointment", {
    p_appointment_id: id,
    p_date: date,
    p_time: time,
  });
  if (error) {
    if (error.code === "23P01") {
      const start = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
      const duration = (new Date(appt.ends_at).getTime() - new Date(appt.starts_at).getTime()) / 60000;
      const who = await clashLabel(date, start, start + duration, id);
      return { ok: false, error: who ? `Se pisa con ${who}. Elegí otro horario.` : "Ese horario se pisa con otro turno." };
    }
    if (error.code === "P0001") return { ok: false, error: "Este turno ya no se puede reprogramar." };
    console.error("[agenda] reschedule_appointment:", error.code, error.message);
    return { ok: false, error: "No pudimos reprogramar el turno. Probá de nuevo." };
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: `Turno reprogramado al ${shortDayLabel(date)}, ${time}.`, newId: newId as string, newDate: date };
}

/**
 * "Atender ahora": el cliente llegó antes de su turno (otro día u otra hora).
 * - Si falta una hora o menos: se inicia como siempre.
 * - Si falta más: el turno se pasa a ahora (misma duración; el horario original queda libre) y se inicia.
 */
export async function attendNow(id: string): Promise<AppointmentActionResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Turno inválido." };
  const { current, appt } = await loadAppointment(id);
  if (!appt) return { ok: false, error: "No encontramos ese turno." };
  if (appt.rescheduled_to) return { ok: false, error: "Este turno fue reprogramado: abrí el turno nuevo." };
  if (appt.status !== "pending" && appt.status !== "confirmed") {
    return { ok: false, error: "Este turno ya no se puede atender ahora." };
  }

  const startsIn = (new Date(appt.starts_at).getTime() - Date.now()) / 60_000;
  if (startsIn <= START_EARLY_MINUTES) return setAppointmentStatus(id, "in_progress");

  const now = localParts(new Date(), current.business.timezone);
  const moved = await rescheduleAppointment(id, now.ymd, now.hhmm);
  if (!moved.ok) {
    return { ok: false, error: moved.error.replace("Elegí otro horario.", "Terminá ese turno primero o reprogramá este.") };
  }

  const started = await setAppointmentStatus(moved.newId!, "in_progress");
  if (!started.ok) {
    return { ok: true, message: `Pasamos el turno a ahora (${now.hhmm}), pero no se pudo iniciar: inicialo desde el turno.`, newId: moved.newId, newDate: now.ymd };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: `Turno pasado a ahora (${now.hhmm}) e iniciado.`, newId: moved.newId, newDate: now.ymd };
}

/** Edita la nota del turno. */
export async function updateAppointmentNotes(id: string, notes: string): Promise<AppointmentActionResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Turno inválido." };
  const clean = notes.trim().slice(0, 300);
  const { current, supabase } = await loadAppointment(id);
  const { data, error } = await supabase
    .from("appointments")
    .update({ notes: clean || null })
    .eq("id", id)
    .eq("business_id", current.business.id)
    .select("id");
  if (error || !data?.length) {
    if (error) console.error("[agenda] update notes:", error.code, error.message);
    return { ok: false, error: "No pudimos guardar la nota." };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Nota guardada." };
}

// ---------------------------------------------------------------------------
// Finalizar (con el cobro en el mismo paso) y cobros
// ---------------------------------------------------------------------------

const paymentInput = z.object({
  id: z.uuid(),
  method: z.enum(["cash", "transfer"]).nullable(),
  amount: z.number().int().min(1).max(100_000_000).nullable(),
});

const PAYMENT_ERRORS: Record<string, string> = {
  appointment_not_found: "No encontramos ese turno.",
  payment_not_found: "No encontramos ese cobro.",
  invalid_status: "Este turno está cancelado o marcado como “No vino”.",
  not_started: "Todavía no llegó la hora de este turno. Si el cliente ya está, tocá “Iniciar”.",
  invalid_amount: "Revisá el monto.",
  already_paid: "Este turno ya tiene un cobro registrado.",
  already_voided: "Ese cobro ya estaba anulado.",
  plan_basic: "Los cobros son del plan Profesional.",
};

function paymentError(where: string, error: { code?: string; message: string }) {
  const known = PAYMENT_ERRORS[error.message];
  if (!known) console.error(`[agenda] ${where}:`, error.code, error.message);
  return { ok: false as const, error: known ?? "No pudimos guardar el cambio. Probá de nuevo." };
}

const paidLabel = (amount: number, method: PaymentMethod) =>
  `${formatPYG(amount)} · ${PAYMENT_METHOD_LABELS[method].toLowerCase()}`;

/**
 * Finaliza el turno y registra cómo pagó (method null = "Finalizar sin cobrar").
 * visitNote: "qué se hizo" (Profesional), se guarda después de finalizar.
 */
export async function finishAppointment(
  id: string,
  method: PaymentMethod | null,
  amount: number | null,
  visitNote?: string,
): Promise<AppointmentActionResult> {
  const current = await requireCurrent();
  // Básico: "Finalizar cita" solo termina el turno (no se registran cobros).
  if (!planFeatures(current.business.plan).payments) method = null;
  const parsed = paymentInput.safeParse({ id, method, amount: method ? amount : null });
  if (!parsed.success) return { ok: false, error: method ? "Revisá el monto." : "Turno inválido." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("finish_appointment", {
    p_appointment_id: parsed.data.id,
    p_method: parsed.data.method ?? undefined,
    p_amount: parsed.data.amount ?? undefined,
  });
  if (error) return paymentError("finish_appointment", error);

  let noteFailed = false;
  const note = visitNote?.trim().slice(0, VISIT_NOTES_MAX);
  if (note && planFeatures(current.business.plan).clientHistory) {
    const { data, error: noteError } = await supabase
      .from("appointments")
      .update({ visit_notes: note })
      .eq("id", parsed.data.id)
      .eq("business_id", current.business.id)
      .select("id");
    if (noteError) console.error("[agenda] visit notes:", noteError.code, noteError.message);
    noteFailed = !!noteError || !data?.length;
  }

  revalidatePath("/dashboard", "layout");
  const noteSuffix = noteFailed ? " La nota no se guardó: agregala desde la ficha del cliente." : "";
  return {
    ok: true,
    message: (parsed.data.method
      ? `Turno finalizado · cobrado ${paidLabel(parsed.data.amount!, parsed.data.method)}.`
      : planFeatures(current.business.plan).payments
        ? "Turno finalizado sin cobro."
        : "Turno finalizado.") + noteSuffix,
  };
}

/** Cobrar un turno ya finalizado (por ejemplo, si se finalizó sin cobrar y pagó después). */
export async function recordPayment(id: string, method: PaymentMethod, amount: number): Promise<AppointmentActionResult> {
  const parsed = paymentInput.safeParse({ id, method, amount });
  if (!parsed.success || !parsed.data.method || !parsed.data.amount) return { ok: false, error: "Revisá el monto." };
  const current = await requireCurrent();
  if (!planFeatures(current.business.plan).payments) return { ok: false, error: PAYMENT_ERRORS.plan_basic };
  const supabase = await createClient();
  const { error } = await supabase.rpc("record_payment", {
    p_appointment_id: parsed.data.id,
    p_amount: parsed.data.amount,
    p_method: parsed.data.method,
  });
  if (error) return paymentError("record_payment", error);
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: `Cobro registrado · ${paidLabel(parsed.data.amount, parsed.data.method)}.` };
}

/** Anula un cobro (queda en el historial; el turno vuelve a "sin cobrar"). */
export async function voidPayment(paymentId: string, reason?: string): Promise<AppointmentActionResult> {
  if (!z.uuid().safeParse(paymentId).success) return { ok: false, error: "Cobro inválido." };
  await requireCurrent();
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_payment", {
    p_payment_id: paymentId,
    p_reason: reason?.trim().slice(0, 200) || undefined,
  });
  if (error) return paymentError("void_payment", error);
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Cobro anulado." };
}

/** Inicio → avisos de clientes: "Listo" (uno) o "Marcar todo como visto". */
export async function markClientActivitySeen(ids: string[]): Promise<AppointmentActionResult> {
  const parsed = z.array(z.uuid()).min(1).max(50).safeParse(ids);
  if (!parsed.success) return { ok: false, error: "No hay avisos para marcar." };
  const current = await requireCurrent();

  const supabase = await createClient();
  const { error } = await supabase
    .from("appointments")
    .update({ client_action_seen_at: new Date().toISOString() })
    .eq("business_id", current.business.id)
    .in("id", parsed.data)
    .is("client_action_seen_at", null);
  if (error) {
    console.error("[inicio] markClientActivitySeen:", error.code, error.message);
    return { ok: false, error: "No pudimos marcar los avisos. Probá de nuevo." };
  }
  revalidatePath("/dashboard");
  return { ok: true, message: "Listo." };
}
