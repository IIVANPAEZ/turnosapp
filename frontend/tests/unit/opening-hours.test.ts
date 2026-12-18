import { describe, expect, it } from "vitest";
import { mergedWeek, openStatus, weekDays, type HoursData } from "@/lib/public/opening-hours";

const TZ = "America/Asuncion"; // UTC-3
// Lunes a viernes 08–12 y 14–20 (dos profesionales que se pisan), sábado 09–13, domingo cerrado.
const data: HoursData = {
  hours: [
    ...[1, 2, 3, 4, 5].flatMap((d) => [
      { weekday: d, start: "08:00", end: "12:00" },
      { weekday: d, start: "14:00", end: "18:00" },
      { weekday: d, start: "17:00", end: "20:00" },
    ]),
    { weekday: 6, start: "09:00", end: "13:00" },
  ],
  closed: [],
};
// 2026-12-18 es viernes. 15:00 en Asunción = 18:00 UTC.
const at = (iso: string) => new Date(iso);

describe("horario de atención", () => {
  it("une las franjas que se pisan", () => {
    expect(mergedWeek(data).get(1)).toEqual([
      [480, 720],
      [840, 1200],
    ]);
  });
  it("abierto ahora, con la hora de cierre de la franja", () => {
    expect(openStatus(data, at("2026-12-18T18:00:00Z"), TZ)).toEqual({ open: true, label: "Abierto ahora · hasta las 20:00" });
  });
  it("en la pausa del mediodía abre hoy; de noche, mañana; el sábado a la tarde, el lunes", () => {
    expect(openStatus(data, at("2026-12-18T16:00:00Z"), TZ)?.label).toBe("Cerrado · abre hoy a las 14:00");
    expect(openStatus(data, at("2026-12-19T00:30:00Z"), TZ)?.label).toBe("Cerrado · abre mañana a las 09:00");
    expect(openStatus(data, at("2026-12-19T18:00:00Z"), TZ)?.label).toBe("Cerrado · abre el lunes a las 08:00");
  });
  it("un feriado de todo el negocio cierra el día", () => {
    const holiday: HoursData = { ...data, closed: [{ from: "2026-12-18T03:00:00Z", to: "2026-12-19T03:00:00Z" }] };
    expect(openStatus(holiday, at("2026-12-18T18:00:00Z"), TZ)?.label).toBe("Cerrado · abre mañana a las 09:00");
  });
  it("sin horarios no dice nada", () => {
    expect(openStatus({ hours: [], closed: [] }, at("2026-12-18T18:00:00Z"), TZ)).toBeNull();
  });
  it("los 7 días con su horario, hoy marcado y el domingo cerrado", () => {
    const days = weekDays(data, at("2026-12-18T18:00:00Z"), TZ);
    expect(days.map((d) => d.letter).join("")).toBe("LMMJVSD");
    expect(days[0]).toEqual({ weekday: 1, letter: "L", name: "Lunes", hours: "08:00–12:00 · 14:00–20:00", today: false });
    expect(days[4].today).toBe(true);
    expect(days[6]).toEqual({ weekday: 7, letter: "D", name: "Domingo", hours: null, today: false });
  });
});
