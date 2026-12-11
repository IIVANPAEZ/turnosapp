"use server";

import { z } from "zod";
import { createPublicClient } from "@/lib/supabase/public";
import type { PublicSlot } from "@/lib/public/actions";

/**
 * Lo que el cliente hace desde su link "Mi turno" (/t/<código>).
 * Sin sesión: la base valida el código, el plazo y los horarios.
 */

export type TurnActionResult =
  | { ok: true; token?: string }
  | { ok: false; code: "gone" | "deadline" | "paused" | "slot" | "error"; message: string };

const token = z.string().regex(/^[A-Za-z0-9_-]{24}$/);
const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const hhmm = z.string().regex(/^\d{2}:\d{2}$/);

/** Errores de la base → mensajes para el cliente. */
const TURN_ERRORS: Record<string, Exclude<TurnActionResult, { ok: true }>> = {
  appointment_not_found: { ok: false, code: "gone", message: "No encontramos este turno." },
  not_changeable: { ok: false, code: "gone", message: "Este turno ya no se puede modificar." },
  change_deadline_passed: {
    ok: false,
    code: "deadline",
    message: "Ya pasó el plazo para hacer cambios desde acá. Escribile al negocio por WhatsApp.",
  },
  booking_paused: {
    ok: false,
    code: "paused",
    message: "Por ahora el negocio no permite cambiar el horario desde acá. Escribile por WhatsApp.",
  },
  slot_unavailable: { ok: false, code: "slot", message: "Ese horario ya no está libre. Elegí otro, por favor." },
  slot_taken: { ok: false, code: "slot", message: "Alguien acaba de reservar ese horario. Elegí otro, por favor." },
};

function fail(fn: string, error: { code?: string; message: string } | null): Exclude<TurnActionResult, { ok: true }> {
  const known = error ? TURN_ERRORS[error.message] : undefined;
  if (known) return known;
  console.error(`[mi turno] ${fn}:`, error?.code, error?.message);
  return { ok: false, code: "error", message: "No pudimos guardar el cambio. Probá de nuevo en un momento." };
}

const INVALID: TurnActionResult = { ok: false, code: "gone", message: "No encontramos este turno." };

export async function confirmTurn(t: string): Promise<TurnActionResult> {
  if (!token.safeParse(t).success) return INVALID;
  const { error } = await createPublicClient().rpc("client_confirm_appointment", { p_token: t });
  return error ? fail("client_confirm_appointment", error) : { ok: true };
}

export async function cancelTurn(t: string, reason: string): Promise<TurnActionResult> {
  if (!token.safeParse(t).success) return INVALID;
  const { error } = await createPublicClient().rpc("client_cancel_appointment", {
    p_token: t,
    p_reason: reason.trim().slice(0, 120) || undefined,
  });
  return error ? fail("client_cancel_appointment", error) : { ok: true };
}

/** Horarios libres para cambiar el turno (mismo profesional y duración). */
export async function fetchRescheduleSlots(t: string, from: string, days: number): Promise<PublicSlot[]> {
  const parsed = z.object({ t: token, from: ymd, days: z.number().int().min(1).max(31) }).safeParse({ t, from, days });
  if (!parsed.success) return [];
  const { data, error } = await createPublicClient().rpc("client_reschedule_slots", {
    p_token: t,
    p_from: from,
    p_days: days,
  });
  if (error) {
    console.error("[mi turno] client_reschedule_slots:", error.code, error.message);
    return [];
  }
  return (data ?? []).map((s) => ({ day: s.day, slot: s.slot.slice(0, 5) }));
}

/** Cambia el horario; devuelve el código del turno nuevo. */
export async function rescheduleTurn(t: string, date: string, time: string): Promise<TurnActionResult> {
  const parsed = z.object({ t: token, date: ymd, time: hhmm }).safeParse({ t, date, time });
  if (!parsed.success) return { ok: false, code: "slot", message: "Elegí un día y un horario." };
  const { data, error } = await createPublicClient().rpc("client_reschedule_appointment", {
    p_token: t,
    p_date: date,
    p_time: time,
  });
  return error ? fail("client_reschedule_appointment", error) : { ok: true, token: data ?? undefined };
}
