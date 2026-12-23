import ExcelJS from "exceljs";
import { STATUS_LABELS } from "@/lib/appointments/status";
import { PAYMENT_METHOD_LABELS } from "@/lib/clients/schemas";
import {
  EMPTY_TEXT,
  EXPORT_COLORS,
  EXPORT_NOTE,
  EXPORT_STATUS_COLORS,
  exportTotals,
  hasSeveralMembers,
  isUnpaid,
  paymentLabel,
  UNPAID_LABEL,
  type ExportInput,
  type ExportRow,
} from "@/lib/income/export";

/** Excel usa ARGB: el hex con la opacidad adelante. */
const argb = (hex: string) => `FF${hex}`;
const COLOR = Object.fromEntries(Object.entries(EXPORT_COLORS).map(([k, v]) => [k, argb(v)])) as typeof EXPORT_COLORS;

const MONEY = "#,##0";
/** Letra fija y presente en Windows, Mac y celulares (Calibri no está en Mac ni iPhone: ahí se vería Times). */
const FONT = "Arial";
const fill = (color: string): ExcelJS.Fill => ({ type: "pattern", pattern: "solid", fgColor: { argb: color } });

type Column = { title: string; width: number; align?: "center" | "right"; numFmt?: string; value: (r: ExportRow) => ExcelJS.CellValue };

/** Planilla de turnos: título, un turno por fila (con filtros) y los totales abajo, como fórmulas. */
export async function buildExcel(input: ExportInput): Promise<Uint8Array<ArrayBuffer>> {
  const { rows } = input;
  const columns: Column[] = [
    // Fecha y hora reales (no texto): se pueden ordenar y filtrar.
    { title: "Fecha", width: 13, align: "center", numFmt: "dd/mm/yyyy", value: (r) => new Date(`${r.date}T00:00:00Z`) },
    { title: "Hora", width: 10, align: "center", numFmt: "hh:mm", value: (r) => r.startMin / 1440 },
    { title: "Cliente", width: 28, value: (r) => r.clientName },
    { title: "Servicio", width: 34, value: (r) => r.serviceName },
    ...(hasSeveralMembers(rows) ? [{ title: "Profesional", width: 22, value: (r: ExportRow) => r.memberName }] : []),
    { title: "Estado", width: 16, align: "center", value: (r) => STATUS_LABELS[r.status] },
    { title: "Precio (₲)", width: 15, align: "right", numFmt: MONEY, value: (r) => r.price },
    { title: "Cobrado (₲)", width: 15, align: "right", numFmt: MONEY, value: (r) => r.payment?.amount ?? null },
    { title: "Cómo pagó", width: 25, value: paymentLabel },
  ];
  const last = columns.length;
  const col = (title: string) => columns.findIndex((c) => c.title.startsWith(title)) + 1;

  const book = new ExcelJS.Workbook();
  book.creator = "TurnoPy";
  const HEADER = 4;
  const sheet = book.addWorksheet("Turnos", {
    views: [{ state: "frozen", ySplit: HEADER, showGridLines: false }],
    pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: `${HEADER}:${HEADER}` },
  });
  columns.forEach((c, i) => (sheet.getColumn(i + 1).width = c.width));

  // Título
  const heading = (row: number, text: string, font: Partial<ExcelJS.Font>, height: number) => {
    sheet.mergeCells(row, 1, row, last);
    const cell = sheet.getCell(row, 1);
    cell.value = text;
    cell.font = { name: FONT, ...font };
    cell.alignment = { vertical: "middle", indent: 1 };
    sheet.getRow(row).height = height;
  };
  heading(1, input.businessName, { size: 16, bold: true, color: { argb: COLOR.text } }, 28);
  heading(2, `Turnos y cobros · ${input.periodLabel}`, { size: 10, color: { argb: COLOR.muted } }, 18);

  // Encabezado de la tabla
  const header = sheet.getRow(HEADER);
  header.height = 24;
  columns.forEach((c, i) => {
    const cell = header.getCell(i + 1);
    cell.value = c.title;
    cell.fill = fill(COLOR.primary);
    cell.font = { name: FONT, size: 10, bold: true, color: { argb: COLOR.white } };
    cell.alignment = { vertical: "middle", horizontal: c.align ?? "left", indent: c.align ? 0 : 1 };
  });

  // Turnos
  const first = HEADER + 1;
  rows.forEach((r, n) => {
    const row = sheet.getRow(first + n);
    row.height = 20;
    columns.forEach((c, i) => {
      const cell = row.getCell(i + 1);
      cell.value = c.value(r);
      if (c.numFmt) cell.numFmt = c.numFmt;
      cell.font = { name: FONT, size: 10, color: { argb: COLOR.text } };
      cell.alignment = { vertical: "middle", horizontal: c.align ?? "left", indent: c.align ? 0 : 1 };
      cell.border = { bottom: { style: "thin", color: { argb: COLOR.line } } };
    });
    const status = row.getCell(col("Estado"));
    status.fill = fill(argb(EXPORT_STATUS_COLORS[r.status].bg));
    status.font = { name: FONT, size: 10, bold: true, color: { argb: argb(EXPORT_STATUS_COLORS[r.status].fg) } };
    if (isUnpaid(r)) row.getCell(col("Cómo pagó")).font = { name: FONT, size: 10, bold: true, color: { argb: COLOR.warning } };
  });

  let at = first + rows.length;
  if (!rows.length) {
    heading(at, EMPTY_TEXT, { color: { argb: COLOR.muted } }, 24);
    at += 1;
  } else {
    sheet.autoFilter = { from: { row: HEADER, column: 1 }, to: { row: at - 1, column: last } };
  }

  // Totales: fórmulas (si corrigen un monto, se actualizan) con el resultado ya calculado.
  const totals = exportTotals(rows);
  const range = (title: string) => {
    const letter = sheet.getColumn(col(title)).letter;
    return `${letter}${first}:${letter}${at - 1}`;
  };
  const sumIf = (label: string, amounts: string) => `SUMIF(${range("Cómo pagó")},"${label}",${range(amounts)})`;
  const lines: { label: string; formula: string; result: number; strong?: boolean; color?: string }[] = [
    { label: "Turnos atendidos", formula: `COUNTIF(${range("Estado")},"${STATUS_LABELS.completed}")`, result: totals.attended },
    { label: PAYMENT_METHOD_LABELS.cash, formula: sumIf(PAYMENT_METHOD_LABELS.cash, "Cobrado"), result: totals.cash },
    { label: PAYMENT_METHOD_LABELS.transfer, formula: sumIf(PAYMENT_METHOD_LABELS.transfer, "Cobrado"), result: totals.transfer },
    { label: "Total cobrado (₲)", formula: `SUM(${range("Cobrado")})`, result: totals.collected, strong: true },
    { label: "Falta cobrar (₲)", formula: sumIf(UNPAID_LABEL, "Precio"), result: totals.unpaid, color: totals.unpaid ? COLOR.warning : undefined },
  ];
  at += 1;
  const amountCol = col("Cobrado");
  for (const l of lines) {
    const row = sheet.getRow(at);
    row.height = 20;
    sheet.mergeCells(at, amountCol - 2, at, amountCol - 1);
    const label = row.getCell(amountCol - 2);
    const value = row.getCell(amountCol);
    label.value = l.label;
    value.value = rows.length ? { formula: l.formula, result: l.result } : 0;
    value.numFmt = MONEY;
    for (const cell of [label, value]) {
      cell.font = { name: FONT, size: 10, bold: !!l.strong, color: { argb: l.color ?? COLOR.text } };
      cell.alignment = { vertical: "middle", horizontal: "right" };
      if (l.strong) cell.border = { top: { style: "thin", color: { argb: COLOR.primary } } };
    }
    at += 1;
  }

  at += 1;
  heading(
    at,
    EXPORT_NOTE,
    { size: 9, italic: true, color: { argb: COLOR.muted } },
    18,
  );

  return new Uint8Array(await book.xlsx.writeBuffer());
}
