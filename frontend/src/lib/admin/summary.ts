import { accessInfo, parseBilling, parsePaidPlan, planPrice, type Plan } from "@/lib/plans";

/**
 * Números del resumen de /admin: cuántos pagan, en prueba, vencidos, altas, y lo cobrado por mes
 * (desde el historial de pagos, sin los deshechos). Los meses van en la hora de Paraguay.
 */

const TZ = "America/Asuncion";
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

export type SummaryBusiness = {
  plan: Plan;
  access_until: string | null;
  last_paid_at: string | null;
  created_at: string;
  /** mensual | anual (sin dato: mensual). */
  billing?: string | null;
};
export type SummaryPayment = { amount: number | null; created_at: string; undone_at: string | null };

export type MonthTotal = { key: string; label: string; total: number; count: number };

export type AdminSummary = {
  /** Con un plan pago vigente. */
  paying: number;
  /** Lo que suman por mes los planes vigentes (el anual cuenta su año ÷ 12; Empresa no cuenta: no tiene precio fijo). */
  monthlyRevenue: number;
  trial: number;
  /** En prueba, con 3 días o menos. */
  trialEndingSoon: number;
  expired: number;
  /** Altas de los últimos 7 días. */
  newThisWeek: number;
  /** Los últimos 6 meses, del actual hacia atrás. */
  months: MonthTotal[];
};

/** "2026-12" (mes en Paraguay). */
export function monthKey(iso: string | number): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" }).formatToParts(
    new Date(iso),
  );
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get("year")}-${get("month")}`;
}

/** "2026-12" → "diciembre 2026" */
export function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

function previousMonth(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

export function summarize(businesses: SummaryBusiness[], payments: SummaryPayment[], now: number = Date.now()): AdminSummary {
  let paying = 0;
  let monthlyRevenue = 0;
  let trial = 0;
  let trialEndingSoon = 0;
  let expired = 0;
  let newThisWeek = 0;

  for (const b of businesses) {
    const access = accessInfo(b.access_until, b.last_paid_at, now);
    if (now - new Date(b.created_at).getTime() <= 7 * DAY_MS) newThisWeek++;
    if (access.until == null) continue; // sin vencimiento: no paga ni está en prueba
    if (access.expired) expired++;
    else if (access.isTrial) {
      trial++;
      if (access.daysLeft! <= 3) trialEndingSoon++;
    } else {
      paying++;
      const plan = parsePaidPlan(b.plan);
      if (plan) {
        monthlyRevenue +=
          parseBilling(b.billing) === "anual" ? Math.round(planPrice(plan, "anual") / 12) : planPrice(plan, "mensual");
      }
    }
  }

  const months: MonthTotal[] = [];
  let key = monthKey(now);
  for (let i = 0; i < 6; i++) {
    months.push({ key, label: monthLabel(key), total: 0, count: 0 });
    key = previousMonth(key);
  }
  for (const p of payments) {
    if (p.undone_at) continue;
    const month = months.find((m) => m.key === monthKey(p.created_at));
    if (!month) continue;
    month.total += p.amount ?? 0;
    month.count++;
  }

  return { paying, monthlyRevenue, trial, trialEndingSoon, expired, newThisWeek, months };
}
