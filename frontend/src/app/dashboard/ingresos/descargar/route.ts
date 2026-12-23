import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { requireBusiness } from "@/lib/auth/dal";
import { exportFileName } from "@/lib/income/export";
import { getExportRows } from "@/lib/income/export-data";
import { buildExcel } from "@/lib/income/export-excel";
import { buildPdf } from "@/lib/income/export-pdf";
import { periodText, resolvePeriod } from "@/lib/income/period";
import { planFeatures } from "@/lib/plans";
import { todayYMD } from "@/lib/time/zone";

/** Descarga los turnos del período en Excel o PDF (?formato=excel|pdf&periodo=…&desde=…&hasta=…, igual que Ingresos). */
export async function GET(request: NextRequest) {
  const { business, member } = await requireBusiness();
  // Mismas reglas que la pantalla: dueño o administrador, y plan con cobros. La pantalla explica el motivo.
  const allowed = (member.role === "owner" || member.role === "admin") && planFeatures(business.plan).payments;
  if (!allowed) redirect("/dashboard/ingresos");

  const period = resolvePeriod(Object.fromEntries(request.nextUrl.searchParams), todayYMD(business.timezone));
  const input = {
    businessName: business.name,
    periodLabel: `${periodText(period)} de ${period.to.slice(0, 4)}`,
    rows: await getExportRows(period.from, period.to),
  };
  const pdf = request.nextUrl.searchParams.get("formato") === "pdf";
  const file = pdf ? buildPdf(input) : await buildExcel(input);

  return new Response(file, {
    headers: {
      "Content-Type": pdf ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${exportFileName(period, pdf ? "pdf" : "xlsx")}"`,
      // Datos de clientes: que no queden guardados en ninguna caché.
      "Cache-Control": "private, no-store",
    },
  });
}
