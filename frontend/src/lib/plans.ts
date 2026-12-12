import { SUPPORT_WHATSAPP } from "@/lib/config";
import { whatsAppLink } from "@/lib/whatsapp";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Planes de TurnoPy. El plan de cada negocio lo cambia el equipo a mano (cuando paga);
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
  "Mensaje de recordatorio con tus palabras",
  "Turnos sin límite por mes",
];

/** WhatsApp de TurnoPy para pasar a Profesional. */
export function upgradeLink(businessName: string): string {
  return whatsAppLink(SUPPORT_WHATSAPP, `Hola, quiero pasar mi negocio "${businessName}" al plan Profesional de TurnoPy.`)!;
}
