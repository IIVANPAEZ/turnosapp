"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { MONTHS_SHORT, WEEKDAYS_LONG, WEEKDAYS_SHORT, weekdayOf } from "@/lib/time/zone";

/** Piezas compartidas por la reserva online y "Mi turno". */

export function BottomBar({ title, subtitle, children }: { title: string; subtitle: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-popover/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{title}</p>
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Una semana (lunes a domingo) con flechas para pasar a la siguiente. */
export function WeekPicker({
  week,
  maxWeek,
  days,
  today,
  lastAllowed,
  slotsByDay,
  selectedDay,
  loading,
  onWeek,
  onDay,
}: {
  week: number;
  maxWeek: number;
  days: string[];
  today: string;
  lastAllowed: string;
  slotsByDay: Record<string, string[]>;
  selectedDay: string | null;
  loading: boolean;
  onWeek: (w: number) => void;
  onDay: (d: string) => void;
}) {
  const first = days[0];
  const last = days[6];
  const month = (d: string) => MONTHS_SHORT[Number(d.slice(5, 7)) - 1];
  const range =
    first.slice(5, 7) === last.slice(5, 7)
      ? `${Number(first.slice(8, 10))} – ${Number(last.slice(8, 10))} ${month(last)}`
      : `${Number(first.slice(8, 10))} ${month(first)} – ${Number(last.slice(8, 10))} ${month(last)}`;
  const title = week === 0 ? "Esta semana" : week === 1 ? "La semana que viene" : `Semana del ${Number(first.slice(8, 10))} ${month(first)}`;
  const arrow =
    "flex size-10 shrink-0 items-center justify-center rounded-lg border bg-card text-muted-foreground transition-colors hover:border-line-strong hover:text-foreground disabled:pointer-events-none disabled:opacity-30";

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2">
        <button type="button" className={arrow} disabled={week <= 0} onClick={() => onWeek(week - 1)} aria-label="Semana anterior">
          <ChevronLeft className="size-5" />
        </button>
        <div className="min-w-0 flex-1 text-center" aria-live="polite">
          <p className="text-sm font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">{range}</p>
        </div>
        <button type="button" className={arrow} disabled={week >= maxWeek} onClick={() => onWeek(week + 1)} aria-label="Semana siguiente">
          <ChevronRight className="size-5" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {days.map((d) => {
          const outside = d < today || d > lastAllowed;
          const count = slotsByDay[d]?.length;
          const known = count !== undefined;
          const disabled = outside || !known || count === 0;
          const selected = d === selectedDay;
          return (
            <button
              key={d}
              type="button"
              disabled={disabled}
              onClick={() => onDay(d)}
              aria-pressed={selected}
              aria-label={`${WEEKDAYS_LONG[weekdayOf(d)]} ${Number(d.slice(8, 10))}: ${
                outside ? "no disponible" : !known ? "cargando" : count ? `${count} horarios libres` : "sin lugar"
              }`}
              className={cn(
                "flex min-w-0 flex-col items-center gap-0.5 rounded-xl border px-0.5 py-2.5 transition-colors",
                selected
                  ? "border-primary/70 bg-primary-soft"
                  : disabled
                    ? "border-transparent bg-inset/60"
                    : "bg-card hover:border-line-strong",
              )}
            >
              <span className={cn("text-[11px]", selected ? "text-primary" : "text-muted-foreground")}>
                {d === today ? "Hoy" : WEEKDAYS_SHORT[weekdayOf(d)]}
              </span>
              <span className={cn("text-lg leading-tight font-semibold tabular", outside && "text-faint")}>
                {Number(d.slice(8, 10))}
              </span>
              <span
                className={cn(
                  "font-mono text-[11px] tabular",
                  outside || (known && !count) ? "text-faint" : "text-success",
                )}
                aria-hidden="true"
              >
                {outside ? "" : !known ? (loading ? "…" : "") : count ? count : "—"}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-center text-[11px] text-faint">El número es la cantidad de horarios libres.</p>
    </div>
  );
}

export function StepTitle({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-2.5 font-medium">
      <span className="flex size-6 items-center justify-center rounded-full bg-raised font-mono text-xs text-muted-foreground">
        {n}
      </span>
      {title}
    </h2>
  );
}
