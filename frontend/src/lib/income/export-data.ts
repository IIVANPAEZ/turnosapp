import "server-only";

import { getCurrentBusiness } from "@/lib/auth/dal";
import type { ExportRow } from "@/lib/income/export";
import { createClient } from "@/lib/supabase/server";
import { addDays, localParts, zonedToUtc } from "@/lib/time/zone";

/** Supabase devuelve como máximo 1000 filas por consulta: se lee de a páginas para no cortar la planilla. */
const PAGE = 1000;

/**
 * Turnos de un período (por la fecha del turno, ambas incluidas) para descargar.
 * Los reprogramados no van: aparece el turno nuevo.
 */
export async function getExportRows(from: string, to: string): Promise<ExportRow[]> {
  const current = await getCurrentBusiness();
  if (!current) throw new Error("Sin negocio");
  const tz = current.business.timezone;
  const start = zonedToUtc(from, "00:00", tz).toISOString();
  const end = zonedToUtc(addDays(to, 1), "00:00", tz).toISOString();
  const supabase = await createClient();

  const rows: ExportRow[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await supabase
      .from("appointments")
      .select(
        "id, starts_at, status, service_name, price, client:clients (full_name), member:business_members (display_name), payments (amount, method, voided_at)",
      )
      .eq("business_id", current.business.id)
      .is("rescheduled_to", null)
      .gte("starts_at", start)
      .lt("starts_at", end)
      .order("starts_at", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + PAGE - 1);
    if (error) throw new Error(`No se pudieron leer los turnos: ${error.message}`);

    for (const a of data) {
      const l = localParts(new Date(a.starts_at), tz);
      const p = a.payments.find((x) => !x.voided_at);
      rows.push({
        date: l.ymd,
        startMin: l.minutes,
        clientName: a.client?.full_name ?? "Cliente",
        serviceName: a.service_name,
        memberName: a.member?.display_name ?? "",
        status: a.status,
        price: a.price,
        payment: p ? { amount: p.amount, method: p.method } : null,
      });
    }
    if (data.length < PAGE) return rows;
  }
}
