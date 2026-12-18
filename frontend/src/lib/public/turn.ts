import "server-only";
import { mediaUrl } from "@/lib/business/media";

import { cache } from "react";
import { connection } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import type { AppointmentStatus } from "@/lib/appointments/status";
import type { PriceType } from "@/lib/services/schemas";
import { localParts } from "@/lib/time/zone";

/** Código del link: 24 caracteres base64url (ver private.new_manage_token). */
export const TURN_TOKEN_PATTERN = /^[A-Za-z0-9_-]{24}$/;

export type ClientTurn = {
  /** Código del turno vigente (cambia si el turno se reprogramó). */
  token: string;
  status: AppointmentStatus;
  /** "YYYY-MM-DD" y "HH:mm" en la zona del negocio */
  date: string;
  start: string;
  end: string;
  durationMinutes: number;
  serviceName: string;
  price: number;
  priceType: PriceType;
  /** Solo el primer nombre. */
  clientName: string;
  business: {
    name: string;
    slug: string;
    whatsapp: string | null;
    /** "Dirección · Ciudad" */
    place: string | null;
    /** Link de Google Maps ("Cómo llegar"); null si el negocio no lo cargó. */
    mapsUrl: string | null;
    timezone: string;
    bookingEnabled: boolean;
    logoUrl: string | null;
  };
  /** El link era de un turno que después se cambió de horario. */
  wasRescheduled: boolean;
  clientAction: "confirmed" | "cancelled" | "rescheduled" | null;
  /** Hasta cuándo se puede cancelar o cambiar ("YYYY-MM-DD" + "HH:mm" locales). */
  changeUntil: { date: string; time: string };
  canConfirm: boolean;
  /** Cancelar (y cambiar, si las reservas online están activas). */
  canChange: boolean;
  canReschedule: boolean;
};

/** El turno del link (o null si el código no existe). */
export const getClientTurn = cache(async (token: string): Promise<ClientTurn | null> => {
  // Siempre datos frescos: el negocio puede confirmar o mover el turno en cualquier momento.
  await connection();
  if (!TURN_TOKEN_PATTERN.test(token)) return null;

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("client_appointment", { p_token: token });
  // Un error de conexión NO es "el link no existe": se muestra la pantalla de error (con Reintentar).
  if (error) throw new Error(`client_appointment: ${error.code} ${error.message}`);
  const t = data?.[0];
  if (!t) return null;

  const start = t.start_time.slice(0, 5);
  const end = t.end_time.slice(0, 5);
  const until = localParts(new Date(t.change_until), t.timezone);
  const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
  const duration = (minutes(end) - minutes(start) + 24 * 60) % (24 * 60) || 24 * 60;

  return {
    token: t.token,
    status: t.status,
    date: t.day,
    start,
    end,
    durationMinutes: duration,
    serviceName: t.service_name,
    price: t.price,
    priceType: t.price_type,
    clientName: t.client_name,
    business: {
      name: t.business_name,
      slug: t.business_slug,
      whatsapp: t.business_whatsapp,
      place: [t.business_address, t.business_city].filter(Boolean).join(" · ") || null,
      mapsUrl: t.business_maps_url,
      timezone: t.timezone,
      bookingEnabled: t.booking_enabled,
      logoUrl: mediaUrl(t.business_logo_path),
    },
    wasRescheduled: t.was_rescheduled,
    clientAction: (t.client_action as ClientTurn["clientAction"]) ?? null,
    changeUntil: { date: until.ymd, time: until.hhmm },
    canConfirm: t.can_confirm,
    canChange: t.can_change,
    canReschedule: t.can_reschedule,
  };
});
