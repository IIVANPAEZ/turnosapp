"use client";

import { useRouter } from "next/navigation";
import { es } from "react-day-picker/locale";
import { Calendar } from "@/components/ui/calendar";
import type { AgendaDay } from "@/lib/agenda/data";
import { agendaHref } from "./agenda-toolbar";

const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** 540 → "9 h" · 510 → "8 h 30 min" */
const hoursLabel = (m: number) => (m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`);

/**
 * Agenda (vista Día, pantallas anchas): calendario del mes para saltar a
 * cualquier día y el horario de atención de ese día con sus pausas.
 */
export function AgendaSidePanel({ day, today }: { day: AgendaDay; today: string }) {
  const router = useRouter();
  const selected = new Date(`${day.date}T12:00:00`);
  const ranges = [...day.hours].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  const total = ranges.reduce((sum, r) => sum + toMinutes(r.end) - toMinutes(r.start), 0);
  const allDay = day.blocks.find((b) => b.allDay);
  const rows: { label: string; range: string; pause?: boolean }[] = [];
  ranges.forEach((r, i) => {
    if (i > 0) rows.push({ label: "Pausa", range: `${ranges[i - 1].end}–${r.start}`, pause: true });
    rows.push({
      label: ranges.length === 1 ? "Horario" : toMinutes(r.start) < 13 * 60 ? "Mañana" : "Tarde",
      range: `${r.start}–${r.end}`,
    });
  });
  const isToday = day.date === today;

  return (
    <aside className="hidden flex-col gap-4 xl:flex" aria-label="Calendario y horario">
      <section className="rounded-xl bg-card p-3 ring-1 ring-border">
        <Calendar
          mode="single"
          locale={es}
          weekStartsOn={1}
          selected={selected}
          defaultMonth={selected}
          today={new Date(`${today}T12:00:00`)}
          onSelect={(d) => d && router.push(agendaHref(ymd(d), "dia"))}
          className="w-full bg-transparent p-0 [--cell-size:--spacing(9)]"
        />
      </section>

      <section className="flex flex-col gap-2.5 rounded-xl bg-card p-4 ring-1 ring-border">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-[15px] font-semibold">{isToday ? "Horarios de hoy" : "Horarios del día"}</h3>
          {total > 0 && !allDay && <span className="text-sm font-semibold text-primary">{hoursLabel(total)}</span>}
        </div>
        {allDay ? (
          <p className="rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">No atendés · {allDay.label}</p>
        ) : rows.length ? (
          rows.map((r) => (
            <div
              key={r.label + r.range}
              className="flex items-center justify-between rounded-lg bg-inset px-3 py-2 text-sm"
            >
              <span className={r.pause ? "text-muted-foreground" : undefined}>{r.label}</span>
              <span className={`font-mono tabular ${r.pause ? "text-muted-foreground" : ""}`}>{r.range}</span>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">Cerrado este día.</p>
        )}
      </section>
    </aside>
  );
}
