import { addDays, hhmmToMinutes, isoWeekday, localParts, minutesToHHMM, WEEKDAYS_LONG, zonedToUtc } from "@/lib/time/zone";

/** Lo que devuelve public_business_hours: franjas semanales (1 = lunes … 7 = domingo) y días cerrados. */
export type HoursData = {
  hours: { weekday: number; start: string; end: string }[];
  closed: { from: string; to: string }[];
};

/** Franjas de cada día ya unidas (las de varios profesionales se pisan o se tocan). En minutos. */
export function mergedWeek(data: HoursData): Map<number, [number, number][]> {
  const week = new Map<number, [number, number][]>();
  for (let d = 1; d <= 7; d++) {
    const ranges = data.hours
      .filter((h) => h.weekday === d)
      .map((h) => [hhmmToMinutes(h.start), hhmmToMinutes(h.end)] as [number, number])
      .sort((a, b) => a[0] - b[0]);
    const merged: [number, number][] = [];
    for (const r of ranges) {
      const last = merged.at(-1);
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
      else merged.push([...r]);
    }
    week.set(d, merged);
  }
  return week;
}

export type OpenStatus = { open: boolean; label: string };

/**
 * "Abierto ahora · hasta las 20:00" / "Cerrado · abre hoy a las 14:00" / "… mañana …" / "… el lunes …".
 * null si el negocio no cargó horarios. Tiene en cuenta los días cerrados de todo el negocio.
 */
export function openStatus(data: HoursData, now: Date, timeZone: string): OpenStatus | null {
  const week = mergedWeek(data);
  if (![...week.values()].some((r) => r.length > 0)) return null;
  const closures = data.closed.map((c) => [new Date(c.from).getTime(), new Date(c.to).getTime()] as const);
  const isClosedAt = (t: number) => closures.some(([a, b]) => t >= a && t < b);

  const here = localParts(now, timeZone);
  const today = isoWeekday(here.ymd);
  if (!isClosedAt(now.getTime())) {
    const current = week.get(today)!.find(([a, b]) => here.minutes >= a && here.minutes < b);
    if (current) return { open: true, label: `Abierto ahora · hasta las ${minutesToHHMM(current[1])}` };
  }

  for (let offset = 0; offset <= 7; offset++) {
    const ymd = addDays(here.ymd, offset);
    for (const [start] of week.get(isoWeekday(ymd))!) {
      if (offset === 0 && start <= here.minutes) continue;
      const hhmm = minutesToHHMM(start);
      if (isClosedAt(zonedToUtc(ymd, hhmm, timeZone).getTime())) continue;
      const when = offset === 0 ? "hoy" : offset === 1 ? "mañana" : `el ${WEEKDAYS_LONG[new Date(`${ymd}T12:00:00Z`).getUTCDay()].toLowerCase()}`;
      return { open: false, label: `Cerrado · abre ${when} a las ${hhmm}` };
    }
  }
  return { open: false, label: "Cerrado por ahora" };
}

export type DayHours = { weekday: number; letter: string; name: string; hours: string | null; today: boolean };

const LETTERS = ["L", "M", "M", "J", "V", "S", "D"];

/** Los 7 días de lunes a domingo con su horario ("08:00–12:00 · 14:00–20:00"; null = cerrado). */
export function weekDays(data: HoursData, now: Date, timeZone: string): DayHours[] {
  const week = mergedWeek(data);
  const today = isoWeekday(localParts(now, timeZone).ymd);
  return [1, 2, 3, 4, 5, 6, 7].map((d) => {
    const ranges = week.get(d)!;
    return {
      weekday: d,
      letter: LETTERS[d - 1],
      name: WEEKDAYS_LONG[d % 7],
      hours: ranges.length ? ranges.map(([a, b]) => `${minutesToHHMM(a)}–${minutesToHHMM(b)}`).join(" · ") : null,
      today: d === today,
    };
  });
}
