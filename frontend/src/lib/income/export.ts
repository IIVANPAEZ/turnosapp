import type { AppointmentStatus } from "@/lib/appointments/status";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/clients/schemas";
import type { Period } from "@/lib/income/period";

/** Un turno en la planilla que se descarga desde Ingresos. */
export type ExportRow = {
  /** Fecha local "YYYY-MM-DD" */
  date: string;
  /** Hora local, en minutos desde la medianoche. */
  startMin: number;
  clientName: string;
  serviceName: string;
  memberName: string;
  status: AppointmentStatus;
  price: number;
  /** Cobro vigente (null = sin cobro). */
  payment: { amount: number; method: PaymentMethod } | null;
};

/** Lo que recibe cada formato para armar el archivo. */
export type ExportInput = { businessName: string; periodLabel: string; rows: ExportRow[] };

export type ExportFormat = "excel" | "pdf";

/** Colores del sistema de diseño en hex, sin # (ni Excel ni el PDF leen las variables CSS). */
export const EXPORT_COLORS = {
  primary: "1E40AF",
  white: "FFFFFF",
  text: "0F172A",
  muted: "64748B",
  line: "E2E8F0",
  warning: "B45309",
};

/** Fondos suaves por estado. Confirmado va en amarillo (en el panel es verde) para distinguirlo de un vistazo de Finalizado. */
export const EXPORT_STATUS_COLORS: Record<AppointmentStatus, { bg: string; fg: string }> = {
  completed: { bg: "E7F6EC", fg: "15803D" },
  confirmed: { bg: "FEF9C3", fg: "854D0E" },
  pending: { bg: "EEF2FD", fg: "1E40AF" },
  in_progress: { bg: "1E40AF", fg: "FFFFFF" },
  no_show: { bg: "FFEDD5", fg: "9A3412" },
  cancelled: { bg: "FEE2E2", fg: "991B1B" },
};

export const UNPAID_LABEL = "Falta cobrar";
export const EMPTY_TEXT = "No hay turnos en este período.";
export const EXPORT_NOTE =
  "Los turnos van por la fecha del turno. En Ingresos, los cobros cuentan el día en que se cobraron: los totales pueden no coincidir.";

export type ExportTotals = {
  attended: number;
  cash: number;
  transfer: number;
  collected: number;
  unpaid: number;
};

/** Finalizado y sin cobro registrado: es lo que falta cobrar. */
export const isUnpaid = (r: ExportRow) => r.status === "completed" && !r.payment;

export function exportTotals(rows: ExportRow[]): ExportTotals {
  const t: ExportTotals = { attended: 0, cash: 0, transfer: 0, collected: 0, unpaid: 0 };
  for (const r of rows) {
    if (r.status === "completed") t.attended += 1;
    if (r.payment) {
      t[r.payment.method] += r.payment.amount;
      t.collected += r.payment.amount;
    }
    if (isUnpaid(r)) t.unpaid += r.price;
  }
  return t;
}

/** Columna "Cómo pagó": el medio, "Falta cobrar", o vacío si el turno no se cobra. */
export const paymentLabel = (r: ExportRow) =>
  r.payment ? PAYMENT_METHOD_LABELS[r.payment.method] : isUnpaid(r) ? UNPAID_LABEL : null;

/** La columna Profesional solo aparece si en el período atendió más de uno. */
export const hasSeveralMembers = (rows: ExportRow[]) => new Set(rows.map((r) => r.memberName)).size > 1;

/** Dirección de la descarga, con el mismo período que se está viendo. */
export function exportHref(p: Pick<Period, "key" | "from" | "to">, format: ExportFormat): string {
  const range = p.key === "rango" ? `&desde=${p.from}&hasta=${p.to}` : "";
  return `/dashboard/ingresos/descargar?formato=${format}&periodo=${p.key}${range}`;
}

/** "turnos-2026-12-23.xlsx" · "turnos-2026-12-01-al-2026-12-31.xlsx" */
export function exportFileName(p: Pick<Period, "from" | "to">, ext: string): string {
  return `turnos-${p.from}${p.from === p.to ? "" : `-al-${p.to}`}.${ext}`;
}
