import { jsPDF } from "jspdf";
import { autoTable, type CellDef, type Styles } from "jspdf-autotable";
import { STATUS_LABELS } from "@/lib/appointments/status";
import { PAYMENT_METHOD_LABELS } from "@/lib/clients/schemas";
import { formatThousands } from "@/lib/format";
import {
  EMPTY_TEXT,
  EXPORT_COLORS,
  EXPORT_NOTE,
  EXPORT_STATUS_COLORS,
  exportTotals,
  hasSeveralMembers,
  isUnpaid,
  paymentLabel,
  type ExportInput,
  type ExportRow,
} from "@/lib/income/export";
import { minutesToHHMM } from "@/lib/time/zone";

const hex = (color: string) => `#${color}`;
const MARGIN = 12;

/**
 * La letra del PDF (Helvetica) solo tiene los caracteres de Europa occidental: ñ y tildes sí,
 * pero no ỹ, ẽ… (se escriben sin la tilde) ni emojis (se sacan).
 */
function plain(text: string): string {
  return [...text.normalize("NFC")]
    .map((c) => (c <= "\u00ff" ? c : c.normalize("NFD").replace(/[^\u0000-\u00ff]/g, "")))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

type Column = { title: string; width?: number; align?: Styles["halign"]; cell: (r: ExportRow) => string | CellDef };

/** PDF en A4 apaisado: un turno por fila, títulos repetidos en cada hoja y los totales al final. */
export function buildPdf(input: ExportInput): Uint8Array<ArrayBuffer> {
  const { rows } = input;
  const columns: Column[] = [
    { title: "Fecha", width: 23, align: "center", cell: (r) => r.date.split("-").reverse().join("/") },
    { title: "Hora", width: 15, align: "center", cell: (r) => minutesToHHMM(r.startMin) },
    { title: "Cliente", cell: (r) => plain(r.clientName) },
    { title: "Servicio", cell: (r) => plain(r.serviceName) },
    ...(hasSeveralMembers(rows) ? [{ title: "Profesional", width: 32, cell: (r: ExportRow) => plain(r.memberName) }] : []),
    {
      title: "Estado",
      width: 28,
      align: "center",
      cell: (r) => ({
        content: STATUS_LABELS[r.status],
        styles: { fontStyle: "bold", fillColor: hex(EXPORT_STATUS_COLORS[r.status].bg), textColor: hex(EXPORT_STATUS_COLORS[r.status].fg) },
      }),
    },
    { title: "Precio (Gs.)", width: 25, align: "right", cell: (r) => formatThousands(r.price) },
    { title: "Cobrado (Gs.)", width: 27, align: "right", cell: (r) => (r.payment ? formatThousands(r.payment.amount) : "") },
    {
      title: "Cómo pagó",
      width: 42,
      cell: (r) => ({
        content: paymentLabel(r) ?? "",
        styles: isUnpaid(r) ? { fontStyle: "bold", textColor: hex(EXPORT_COLORS.warning) } : {},
      }),
    },
  ];

  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setProperties({ title: `Turnos y cobros - ${plain(input.businessName)}`, creator: "TurnoPy" });

  doc.setFont("helvetica", "bold").setFontSize(16).setTextColor(hex(EXPORT_COLORS.text));
  doc.text(plain(input.businessName), MARGIN, 18);
  doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(hex(EXPORT_COLORS.muted));
  doc.text(`Turnos y cobros · ${input.periodLabel}`, MARGIN, 24);

  const line = { lineColor: hex(EXPORT_COLORS.line), lineWidth: { bottom: 0.2 } };
  let endY = 0;
  autoTable(doc, {
    startY: 30,
    margin: { top: 14, right: MARGIN, bottom: 16, left: MARGIN },
    theme: "plain",
    rowPageBreak: "avoid",
    styles: { font: "helvetica", fontSize: 9, cellPadding: { vertical: 1.8, horizontal: 2 }, valign: "middle", textColor: hex(EXPORT_COLORS.text) },
    headStyles: { fillColor: hex(EXPORT_COLORS.primary), textColor: hex(EXPORT_COLORS.white), fontStyle: "bold" },
    bodyStyles: line,
    columnStyles: Object.fromEntries(columns.map((c, i) => [i, { cellWidth: c.width ?? "auto", halign: c.align ?? "left" }])),
    head: [columns.map((c) => ({ content: c.title, styles: { halign: c.align ?? "left" } }))],
    body: rows.length
      ? rows.map((r) => columns.map((c) => c.cell(r)))
      : [[{ content: EMPTY_TEXT, colSpan: columns.length, styles: { textColor: hex(EXPORT_COLORS.muted) } }]],
    didDrawPage: (d) => {
      endY = d.cursor?.y ?? endY;
    },
  });

  // Totales, sin cortarlos entre dos hojas.
  const totals = exportTotals(rows);
  const strong: Partial<Styles> = { fontStyle: "bold", lineColor: hex(EXPORT_COLORS.primary), lineWidth: { top: 0.3 } };
  const warning: Partial<Styles> = totals.unpaid ? { textColor: hex(EXPORT_COLORS.warning) } : {};
  const total = (label: string, value: number, styles: Partial<Styles> = {}): CellDef[] => [
    { content: label, styles },
    { content: formatThousands(value), styles },
  ];
  autoTable(doc, {
    startY: endY + 6,
    pageBreak: "avoid",
    margin: { top: 14, right: MARGIN, bottom: 22, left: pageWidth - MARGIN - 85 },
    theme: "plain",
    styles: { font: "helvetica", fontSize: 10, cellPadding: { vertical: 1.5, horizontal: 2 }, halign: "right", textColor: hex(EXPORT_COLORS.text) },
    columnStyles: { 0: { cellWidth: 55 }, 1: { cellWidth: 30 } },
    body: [
      total("Turnos atendidos", totals.attended),
      total(PAYMENT_METHOD_LABELS.cash, totals.cash),
      total(PAYMENT_METHOD_LABELS.transfer, totals.transfer),
      total("Total cobrado (Gs.)", totals.collected, strong),
      total("Falta cobrar (Gs.)", totals.unpaid, warning),
    ],
  });

  // Pie: aclaración en la última hoja y número de página en todas.
  const count = doc.getNumberOfPages();
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(hex(EXPORT_COLORS.muted));
  for (let n = 1; n <= count; n++) {
    doc.setPage(n);
    if (n === count) doc.text(EXPORT_NOTE, MARGIN, pageHeight - 8);
    doc.text(`Página ${n} de ${count}`, pageWidth - MARGIN, pageHeight - 8, { align: "right" });
  }

  return new Uint8Array(doc.output("arraybuffer"));
}
