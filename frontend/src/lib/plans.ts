import { SUPPORT_WHATSAPP } from "@/lib/config";
import { formatThousands } from "@/lib/format";
import { whatsAppLink } from "@/lib/whatsapp";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Planes de TurnoPy. El plan y el vencimiento (access_until) de cada negocio los cambia TurnoPy desde /admin al confirmar un pago;
 * la base de datos también controla lo que el Básico no puede hacer (cobros, reservas sobre el límite).
 *
 * Básico: agenda, reservas online, "Mi turno", recordatorios; sin cobros ni ingresos, recordatorio con
 * el texto de TurnoPy, lista de clientes sin ficha (la ficha con historial y notas de visita es de Profesional),
 * hasta 150 turnos por mes.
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
  /** Ficha del cliente: historial, "Qué se hizo" en cada visita (si no: solo la lista de clientes). */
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
  "Ficha de cada cliente: historial y qué se hizo en cada visita",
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
  /** Está (o estaba) en la prueba gratis: nunca pagó. */
  isTrial: boolean;
};

/** Estado del acceso. La prueba es "tiene vencimiento y nunca pagó" (businesses.last_paid_at). */
export function accessInfo(until: string | null, lastPaidAt: string | null, now: number = Date.now()): AccessInfo {
  if (!until) return { until: null, expired: false, daysLeft: null, isTrial: false };
  const end = new Date(until).getTime();
  const expired = end <= now;
  return {
    until,
    expired,
    daysLeft: expired ? 0 : Math.ceil((end - now) / DAY_MS),
    isTrial: lastPaidAt == null,
  };
}

/** Planes que el negocio contrata solo, desde la app (Empresa se habla por WhatsApp). */
export const PAID_PLANS = ["basico", "profesional"] as const;
export type PaidPlan = (typeof PAID_PLANS)[number];

/** Precio por mes, en guaraníes. */
export const PLAN_PRICE_GS: Record<PaidPlan, number> = { basico: 79_000, profesional: 149_000 };
export const PLAN_PRICES: Record<PaidPlan, string> = {
  basico: `Gs. ${formatThousands(PLAN_PRICE_GS.basico)}`,
  profesional: `Gs. ${formatThousands(PLAN_PRICE_GS.profesional)}`,
};

/** "basico" | "profesional" desde la URL (?plan=...); "prueba" o cualquier otra cosa → null. */
export function parsePaidPlan(value: string | string[] | undefined | null): PaidPlan | null {
  const v = Array.isArray(value) ? value[0] : value;
  return (PAID_PLANS as readonly string[]).includes(v ?? "") ? (v as PaidPlan) : null;
}

/**
 * Cuánto paga un negocio por el plan que pidió:
 *  - "diferencia": tiene el Básico pagado y vigente y pasa al Profesional → solo la diferencia, mantiene su vencimiento;
 *  - "al-vencer": tiene el Profesional pagado y vigente y baja al Básico → sigue con el Profesional y paga el Básico al vencer;
 *  - "mes": cualquier otro caso (prueba, vencido, renovación) → el mes completo.
 * Igual que public.admin_confirm_payment (modos 'diferencia' y 'mes').
 */
export type PaymentQuote = { kind: "mes" | "diferencia" | "al-vencer"; amount: number };

export function paymentQuote(requested: PaidPlan, plan: Plan, access: AccessInfo): PaymentQuote {
  const paidAndActive = !access.isTrial && !access.expired && access.until != null;
  if (paidAndActive && plan === "basico" && requested === "profesional") {
    return { kind: "diferencia", amount: PLAN_PRICE_GS.profesional - PLAN_PRICE_GS.basico };
  }
  if (paidAndActive && plan === "profesional" && requested === "basico") {
    return { kind: "al-vencer", amount: PLAN_PRICE_GS.basico };
  }
  return { kind: "mes", amount: PLAN_PRICE_GS[requested] };
}

/** "Gs. 70.000" */
export function formatGs(amount: number): string {
  return `Gs. ${formatThousands(amount)}`;
}

/** "18/01" en la hora de Paraguay. */
export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat("es-PY", { day: "2-digit", month: "2-digit", timeZone: "America/Asuncion" }).format(
    new Date(iso),
  );
}

/** WhatsApp de TurnoPy para pedir los datos de pago de un plan (los datos no se publican en la página). */
export function paymentInfoLink(plan: PaidPlan, businessName: string, quote: PaymentQuote): string {
  const what =
    quote.kind === "diferencia"
      ? `pasarme al plan Profesional pagando la diferencia (${formatGs(quote.amount)})`
      : quote.kind === "al-vencer"
        ? `pasarme al plan Básico (${formatGs(quote.amount)} por mes) cuando venza mi plan actual`
        : `el plan ${PLAN_LABELS[plan]} de TurnoPy (${formatGs(quote.amount)} por mes)`;
  const verb = quote.kind === "mes" ? "elegí" : "quiero";
  return whatsAppLink(
    SUPPORT_WHATSAPP,
    `Hola, ${verb} ${what} para mi negocio "${businessName}". ¿Me pasan los datos para el pago?`,
  )!;
}
