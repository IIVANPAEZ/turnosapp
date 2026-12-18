import { accessInfo, PAID_WARNING_DAYS, TRIAL_URGENT_DAYS } from "@/lib/plans";

/**
 * Seguimiento en /admin: a quién conviene escribirle y con qué mensaje de WhatsApp.
 * Un negocio cae en un solo grupo, en este orden: pago pendiente, vencido, prueba por terminar,
 * plan por vencer, sin usar (sin turnos a los 2 días del alta).
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export type FollowUp = "pendiente" | "vencido" | "prueba-por-terminar" | "plan-por-vencer" | "sin-usar";

export const FOLLOW_UP_LABELS: Record<FollowUp, string> = {
  pendiente: "Pago pendiente",
  vencido: "Vencidos",
  "prueba-por-terminar": "Prueba por terminar",
  "plan-por-vencer": "Plan por vencer",
  "sin-usar": "Sin usar",
};

export type FollowUpBusiness = {
  requested_plan: string | null;
  access_until: string | null;
  last_paid_at: string | null;
  created_at: string;
  appointments_total: number;
};

export function followUp(b: FollowUpBusiness, now: number = Date.now()): FollowUp | null {
  if (b.requested_plan) return "pendiente";
  const access = accessInfo(b.access_until, b.last_paid_at, now);
  if (access.expired) return "vencido";
  if (access.daysLeft != null && access.isTrial && access.daysLeft <= TRIAL_URGENT_DAYS) return "prueba-por-terminar";
  if (access.daysLeft != null && !access.isTrial && access.daysLeft <= PAID_WARNING_DAYS) return "plan-por-vencer";
  if (b.appointments_total === 0 && now - new Date(b.created_at).getTime() >= 2 * DAY_MS) return "sin-usar";
  return null;
}

export type MessageContext = {
  ownerName: string | null;
  businessName: string;
  planLabel: string;
  requestedLabel: string | null;
  /** "18/01" */
  until: string | null;
  isTrial: boolean;
};

/** Mensaje de WhatsApp para el dueño, según el grupo. Nunca incluye datos bancarios (se pasan en el chat). */
export function followUpMessage(kind: FollowUp | null, c: MessageContext): string {
  const name = c.ownerName ? ` ${c.ownerName.trim().split(/\s+/)[0]}` : "";
  const hola = `Hola${name}, te escribo de TurnoPy.`;
  const biz = `"${c.businessName}"`;
  switch (kind) {
    case "pendiente":
      return `${hola} Vi que elegiste el plan ${c.requestedLabel} para ${biz}. ¿Te paso los datos para el pago?`;
    case "vencido":
      return c.isTrial
        ? `${hola} Tu prueba gratis de ${biz} terminó, pero tus turnos y clientes siguen guardados. Si querés seguir, te ayudo a elegir un plan.`
        : `${hola} Tu plan de ${biz} venció el ${c.until}. Tus datos siguen guardados: ¿te paso los datos para renovarlo?`;
    case "prueba-por-terminar":
      return `${hola} Tu prueba gratis de ${biz} termina el ${c.until}. ¿Te ayudo a elegir un plan para seguir sin cortes?`;
    case "plan-por-vencer":
      return `${hola} Tu plan ${c.planLabel} de ${biz} vence el ${c.until}. ¿Te paso los datos para renovarlo?`;
    case "sin-usar":
      return `${hola} Vi que creaste ${biz} y todavía no cargaste turnos. ¿Te ayudo a configurarlo para que tus clientes empiecen a reservar?`;
    default:
      return `Hola${name}, te escribo de TurnoPy por ${biz}.`;
  }
}

/** "hoy" · "ayer" · "hace 5 días" · "hace 2 meses" · "nunca" */
export function timeAgo(iso: string | null, now: number = Date.now()): string {
  if (!iso) return "nunca";
  const days = Math.floor((now - new Date(iso).getTime()) / DAY_MS);
  if (days <= 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 60) return `hace ${days} días`;
  return `hace ${Math.floor(days / 30)} meses`;
}
