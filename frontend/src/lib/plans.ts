import { SUPPORT_WHATSAPP } from "@/lib/config";
import { whatsAppLink } from "@/lib/whatsapp";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Planes de TurnoPy. El plan y el vencimiento (access_until) de cada negocio los cambia el equipo a mano (cuando paga);
 * la base de datos también controla lo que el Básico no puede hacer (cobros, reservas sobre el límite).
 *
 * Básico: agenda, reservas online, "Mi turno", recordatorios; sin cobros ni ingresos, recordatorio con
 * el texto de TurnoPy, ficha del cliente con sus turnos de hoy y próximos, hasta 150 turnos por mes.
 * Profesional y Empresa: todo, sin límite.
 */
export type Plan = Database["public"]["Enums"]["business_plan"];

export const PLAN_LABELS: Record<Plan, string> = {
  basico: "Básico",
  profesional: "Profesional",
  empresa: "Empresa",
};

/** Turnos por mes del Básico (sin contar cancelados). Igual que en la base (private.check_monthly_limit). */
export const BASIC_MONTHLY_LIMIT = 150;
/** Desde cuántos turnos del mes se avisa en el Inicio. */
export const BASIC_LIMIT_WARNING = 120;

export type PlanFeatures = {
  /** Cobro al finalizar, "Registrar cobro" e Ingresos. */
  payments: boolean;
  /** Mensaje de recordatorio propio. */
  customMessages: boolean;
  /** Ficha del cliente con los turnos pasados (si no: hoy y próximos). */
  clientHistory: boolean;
  /** Turnos por mes (null = sin límite). */
  monthlyLimit: number | null;
};

export function planFeatures(plan: Plan): PlanFeatures {
  const pro = plan !== "basico";
  return { payments: pro, customMessages: pro, clientHistory: pro, monthlyLimit: pro ? null : BASIC_MONTHLY_LIMIT };
}

/** Lo que tiene Profesional y no el Básico (para los avisos). */
export const PRO_HIGHLIGHTS = [
  "Cobro al finalizar e Ingresos por día, semana y mes",
  "Historial completo de cada cliente",
  "Recordatorio personalizado",
  "Turnos sin límite por mes",
];

/** "Pasar a Profesional" desde el panel: a "Elegí tu plan" con el Profesional marcado. */
export const UPGRADE_HREF = "/plan?plan=profesional";

// -----------------------------------------------------------------------------
// Acceso: prueba gratis y vencimiento (businesses.access_until)
// -----------------------------------------------------------------------------

/** Días de prueba gratis de un negocio nuevo. Igual que el default de businesses.access_until. */
export const TRIAL_DAYS = 14;
/** Con cuántos días (o menos) el aviso de la prueba pasa a color de alerta. */
export const TRIAL_URGENT_DAYS = 3;
/** Con cuántos días (o menos) se avisa a un negocio que paga que su plan vence. */
export const PAID_WARNING_DAYS = 5;

const DAY_MS = 24 * 60 * 60 * 1000;

export type AccessInfo = {
  /** Hasta cuándo puede usar TurnoPy (null = sin vencimiento). */
  until: string | null;
  expired: boolean;
  /** Días que quedan, redondeando hacia arriba (null = sin vencimiento; 0 = vencido). */
  daysLeft: number | null;
  /** Está (o estaba) en la prueba gratis: nunca le extendieron el acceso. */
  isTrial: boolean;
};

/** Estado del acceso. La prueba se reconoce porque el vencimiento sigue a ~14 días del alta. */
export function accessInfo(until: string | null, createdAt: string, now: number = Date.now()): AccessInfo {
  if (!until) return { until: null, expired: false, daysLeft: null, isTrial: false };
  const end = new Date(until).getTime();
  const expired = end <= now;
  return {
    until,
    expired,
    daysLeft: expired ? 0 : Math.ceil((end - now) / DAY_MS),
    isTrial: end - new Date(createdAt).getTime() <= (TRIAL_DAYS + 1) * DAY_MS,
  };
}

/** Planes que el negocio contrata solo, desde la app (Empresa se habla por WhatsApp). */
export const PAID_PLANS = ["basico", "profesional"] as const;
export type PaidPlan = (typeof PAID_PLANS)[number];

export const PLAN_PRICES: Record<PaidPlan, string> = { basico: "Gs. 89.000", profesional: "Gs. 159.000" };

/** "basico" | "profesional" desde la URL (?plan=...); "prueba" o cualquier otra cosa → null. */
export function parsePaidPlan(value: string | string[] | undefined | null): PaidPlan | null {
  const v = Array.isArray(value) ? value[0] : value;
  return (PAID_PLANS as readonly string[]).includes(v ?? "") ? (v as PaidPlan) : null;
}

/** WhatsApp de TurnoPy para pedir los datos de pago de un plan (los datos no se publican en la página). */
export function paymentInfoLink(plan: PaidPlan, businessName: string): string {
  return whatsAppLink(
    SUPPORT_WHATSAPP,
    `Hola, elegí el plan ${PLAN_LABELS[plan]} de TurnoPy (${PLAN_PRICES[plan]} por mes) para mi negocio "${businessName}". ¿Me pasan los datos para el pago?`,
  )!;
}
