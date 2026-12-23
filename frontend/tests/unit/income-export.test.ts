import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { exportFileName, exportHref, exportTotals, type ExportRow } from "@/lib/income/export";
import { buildExcel } from "@/lib/income/export-excel";
import { buildPdf } from "@/lib/income/export-pdf";

const row = (over: Partial<ExportRow> = {}): ExportRow => ({
  date: "2026-12-23",
  startMin: 15 * 60,
  clientName: "Clara",
  serviceName: "Perfilado",
  memberName: "Ana",
  status: "completed",
  price: 50000,
  payment: { amount: 50000, method: "cash" },
  ...over,
});

const ROWS = [
  row(),
  row({ clientName: "Belén", payment: { amount: 40000, method: "transfer" } }),
  row({ clientName: "Rubén", payment: null, price: 70000 }),
  row({ clientName: "Sady", status: "cancelled", payment: null }),
  row({ clientName: "Maura", status: "no_show", payment: null }),
  row({ clientName: "Angy", status: "confirmed", payment: null }),
];

async function open(rows: ExportRow[]) {
  const book = new ExcelJS.Workbook();
  const bytes = await buildExcel({ businessName: "Mi local", periodLabel: "23 de diciembre de 2026", rows });
  await book.xlsx.load(bytes.buffer);
  return book.worksheets[0];
}

const headers = (s: ExcelJS.Worksheet) => (s.getRow(4).values as unknown[]).slice(1);

describe("descarga de Ingresos", () => {
  it("cancelados, no vino y por venir no suman", () => {
    expect(exportTotals(ROWS)).toEqual({ attended: 3, cash: 50000, transfer: 40000, collected: 90000, unpaid: 70000 });
  });

  it("la dirección y el nombre del archivo siguen el período", () => {
    expect(exportHref({ key: "hoy", from: "2026-12-23", to: "2026-12-23" }, "pdf")).toBe("/dashboard/ingresos/descargar?formato=pdf&periodo=hoy");
    expect(exportHref({ key: "rango", from: "2026-12-01", to: "2026-12-05" }, "excel")).toContain("&desde=2026-12-01&hasta=2026-12-05");
    expect(exportFileName({ from: "2026-12-23", to: "2026-12-23" }, "xlsx")).toBe("turnos-2026-12-23.xlsx");
    expect(exportFileName({ from: "2026-12-01", to: "2026-12-31" }, "xlsx")).toBe("turnos-2026-12-01-al-2026-12-31.xlsx");
  });

  it("fecha, hora y montos van como valores, no como texto", async () => {
    const s = await open(ROWS);
    const r = s.getRow(5);
    expect(r.getCell(1).value).toEqual(new Date("2026-12-23T00:00:00Z"));
    expect(r.getCell(2).numFmt).toBe("hh:mm");
    expect(r.getCell(6).value).toBe(50000);
    expect(s.getRow(7).getCell(8).value).toBe("Falta cobrar");
    expect(s.autoFilter).toBe("A4:H10");
  });

  it("los totales son fórmulas con el resultado calculado", async () => {
    const s = await open(ROWS);
    const cells = [12, 13, 14, 15, 16].map((n) => s.getRow(n).getCell(7).value);
    expect(cells).toMatchObject([
      { formula: 'COUNTIF(E5:E10,"Finalizado")', result: 3 },
      { formula: 'SUMIF(H5:H10,"Efectivo",G5:G10)', result: 50000 },
      { result: 40000 },
      { formula: "SUM(G5:G10)", result: 90000 },
      { formula: 'SUMIF(H5:H10,"Falta cobrar",F5:F10)', result: 70000 },
    ]);
  });

  it("Profesional aparece solo si atendió más de uno", async () => {
    expect(headers(await open(ROWS))).not.toContain("Profesional");
    expect(headers(await open([row(), row({ memberName: "Lucía" })]))).toContain("Profesional");
  });

  it("un nombre que parece fórmula queda como texto", async () => {
    expect((await open([row({ clientName: "=1+1" })])).getRow(5).getCell(3).value).toBe("=1+1");
  });

  it("sin turnos: lo dice y no falla", async () => {
    expect((await open([])).getRow(5).getCell(1).value).toBe("No hay turnos en este período.");
  });
});

describe("PDF de Ingresos", () => {
  const pdf = (rows: ExportRow[]) =>
    Buffer.from(buildPdf({ businessName: "Mi local", periodLabel: "23 de diciembre de 2026", rows })).toString("latin1");
  const pages = (s: string) => s.match(/\/Type \/Page\b(?!s)/g)?.length;

  it("trae los turnos y los mismos totales que el Excel", () => {
    const s = pdf(ROWS);
    expect(s.startsWith("%PDF-")).toBe(true);
    for (const text of ["Mi local", "23/12/2026", "15:00", "Belén", "Falta cobrar", "90.000", "70.000"]) expect(s).toContain(`(${text})`);
    expect(pages(s)).toBe(1);
  });

  it("si no entra en una hoja, repite los títulos y numera las páginas", () => {
    const s = pdf(Array.from({ length: 100 }, () => row()));
    const n = pages(s)!;
    expect(n).toBeGreaterThan(1);
    expect(s.match(/\(Servicio\)/g)).toHaveLength(n);
    expect(s).toContain(`(Página ${n} de ${n})`);
  });

  it("letras que la fuente no tiene: guaraní sin la tilde nasal, emojis afuera", () => {
    const s = pdf([row({ clientName: "Ysapỹ Núñez 💅" })]);
    expect(s).toContain("(Ysapy Núñez)");
  });

  it("sin turnos: lo dice y no falla", () => {
    expect(pdf([])).toContain("(No hay turnos en este período.)");
  });
});
