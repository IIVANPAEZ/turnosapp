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
 * hasta 150 reservas online por mes (los turnos que carga el negocio no tienen límite).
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
  "Cobro al terminar cada turno y lo que falta cobrar",
  "Tus ingresos por día, semana, mes y servicio",
  "Tus turnos y cobros en Excel o PDF",
  "Ficha de cada cliente: visitas, pagos y qué se hizo",
  "El recordatorio escrito con tus palabras",
  "Reservas online sin límite",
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

/** Precio por mes, en guaraníes. Igual que private.plan_price. */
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

// -----------------------------------------------------------------------------
// Pago mensual o anual (businesses.billing / requested_billing)
// -----------------------------------------------------------------------------

export const BILLINGS = ["mensual", "anual"] as const;
export type Billing = (typeof BILLINGS)[number];

/** El año se paga como 10 meses: 2 meses gratis. Igual que private.plan_price_annual. */
export const ANNUAL_PAID_MONTHS = 10;
export const ANNUAL_FREE_MONTHS = 12 - ANNUAL_PAID_MONTHS;

/** "mensual" | "anual" desde la URL o la base (?pago=anual); cualquier otra cosa → "mensual". */
export function parseBilling(value: string | string[] | undefined | null): Billing {
  const v = Array.isArray(value) ? value[0] : value;
  return v === "anual" ? "anual" : "mensual";
}

/** Precio del plan por el período: por mes o por año. */
export function planPrice(plan: PaidPlan, billing: Billing): number {
  return billing === "anual" ? PLAN_PRICE_GS[plan] * ANNUAL_PAID_MONTHS : PLAN_PRICE_GS[plan];
}

/** Lo que se ahorra pagando el año (los meses gratis). */
export function annualSavings(plan: PaidPlan): number {
  return PLAN_PRICE_GS[plan] * ANNUAL_FREE_MONTHS;
}

/** "por mes" | "por año" */
export function billingPer(billing: Billing): string {
  return billing === "anual" ? "por año" : "por mes";
}

/** Suma meses como Postgres (timestamptz + interval, en UTC): el 31/01 + 1 mes es el 28/02. */
function addMonthsUTC(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}

/** Meses que le quedan a un vencimiento, contando el mes empezado como entero (mínimo 1). Igual que private.months_left. */
export function monthsLeft(until: string, now: number = Date.now()): number {
  const end = new Date(until).getTime();
  const start = new Date(now);
  let n = 0;
  while (addMonthsUTC(start, n).getTime() < end) n++;
  return Math.max(n, 1);
}

/**
 * Lo que paga un Básico pagado y vigente para pasar al Profesional (mantiene su vencimiento). Igual que private.upgrade_price.
 *  - mensual: la diferencia de un mes;
 *  - anual: la diferencia anual ÷ 12 por cada mes que le queda (máximo 12), redondeado a mil.
 */
export function upgradePrice(billing: Billing, until: string, now: number = Date.now()): number {
  if (billing !== "anual") return PLAN_PRICE_GS.profesional - PLAN_PRICE_GS.basico;
  const perMonth = (planPrice("profesional", "anual") - planPrice("basico", "anual")) / 12;
  return Math.round((Math.min(monthsLeft(until, now), 12) * perMonth) / 1000) * 1000;
}

/**
 * Cuánto paga un negocio por el plan que pidió:
 *  - "diferencia": tiene el Básico pagado y vigente y pasa al Profesional → solo la diferencia (upgradePrice),
 *    mantiene su vencimiento; si pagó el año, por los meses que le quedan (months);
 *  - "al-vencer": tiene el Profesional pagado y vigente y baja al Básico → sigue con el Profesional y paga el Básico al vencer;
 *  - "mes" / "anual": cualquier otro caso (prueba, vencido, renovación) → el período completo que eligió.
 * kind es también el modo de public.admin_confirm_payment ('mes', 'anual', 'diferencia').
 */
export type PaymentQuote = {
  kind: "mes" | "anual" | "diferencia" | "al-vencer";
  amount: number;
  /** Período del pago: el pedido, o en la diferencia el que ya tiene. */
  billing: Billing;
  /** Solo en la diferencia anual: meses que se cobran. */
  months?: number;
};

export type QuoteBusiness = {
  plan: Plan;
  access: AccessInfo;
  /** Cómo pagó el plan vigente (null = nunca pagó). */
  billing: Billing | null;
};

export function paymentQuote(
  requested: PaidPlan,
  requestedBilling: Billing,
  business: QuoteBusiness,
  now: number = Date.now(),
): PaymentQuote {
  const { plan, access } = business;
  const paidAndActive = !access.isTrial && !access.expired && access.until != null;
  if (paidAndActive && plan === "basico" && requested === "profesional") {
    const billing = business.billing ?? "mensual";
    return {
      kind: "diferencia",
      amount: upgradePrice(billing, access.until!, now),
      billing,
      ...(billing === "anual" ? { months: Math.min(monthsLeft(access.until!, now), 12) } : {}),
    };
  }
  if (paidAndActive && plan === "profesional" && requested === "basico") {
    return { kind: "al-vencer", amount: planPrice("basico", requestedBilling), billing: requestedBilling };
  }
  return {
    kind: requestedBilling === "anual" ? "anual" : "mes",
    amount: planPrice(requested, requestedBilling),
    billing: requestedBilling,
  };
}

/** "1 mes" | "6 meses" */
export function monthsLabel(n: number): string {
  return n === 1 ? "1 mes" : `${n} meses`;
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
  const per = billingPer(quote.billing);
  const what =
    quote.kind === "diferencia"
      ? quote.months
        ? `pasarme al plan Profesional pagando la diferencia por ${quote.months === 1 ? "el mes que me queda" : `los ${quote.months} meses que me quedan`} (${formatGs(quote.amount)})`
        : `pasarme al plan Profesional pagando la diferencia (${formatGs(quote.amount)})`
      : quote.kind === "al-vencer"
        ? `pasarme al plan Básico${quote.billing === "anual" ? " con pago anual" : ""} (${formatGs(quote.amount)} ${per}) cuando venza mi plan actual`
        : `el plan ${PLAN_LABELS[plan]} de TurnoPy${quote.billing === "anual" ? " con pago anual" : ""} (${formatGs(quote.amount)} ${per})`;
  const verb = quote.kind === "mes" || quote.kind === "anual" ? "elegí" : "quiero";
  return whatsAppLink(
    SUPPORT_WHATSAPP,
    `Hola, ${verb} ${what} para mi negocio "${businessName}". ¿Me pasan los datos para el pago?`,
  )!;
}
