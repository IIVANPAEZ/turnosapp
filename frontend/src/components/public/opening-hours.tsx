"use client";

import { useState } from "react";
import type { DayHours, OpenStatus } from "@/lib/public/opening-hours";
import { cn } from "@/lib/utils";

/**
 * "● Abierto ahora · hasta las 20:00" (verde) o "● Cerrado · abre mañana a las 09:00" (gris).
 * Responde la primera duda del cliente antes de reservar.
 */
export function OpenBadge({ status, className }: { status: OpenStatus; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2 text-sm font-medium", status.open ? "text-success" : "text-muted-foreground", className)}>
      <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", status.open ? "bg-success" : "bg-faint")} />
      {status.label}
    </p>
  );
}

/**
 * La semana en una fila (L M M J V S D): hoy elegido de entrada; tocar otro día muestra su horario.
 * Días cerrados en gris; el de hoy, si no está elegido, con un borde azul suave.
 */
export function WeekStrip({ days, className }: { days: DayHours[]; className?: string }) {
  const [selected, setSelected] = useState(() => days.findIndex((d) => d.today));
  const day = days[selected] ?? days[0];
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div role="group" aria-label="Horario de atención por día" className="flex gap-1">
        {days.map((d, i) => {
          const isSelected = i === selected;
          return (
            <button
              key={d.weekday}
              type="button"
              onClick={() => setSelected(i)}
              aria-pressed={isSelected}
              aria-label={`${d.name}${d.today ? " (hoy)" : ""}: ${d.hours ?? "cerrado"}`}
              className={cn(
                "flex size-8 items-center justify-center rounded-lg text-xs font-semibold transition-colors",
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : d.hours
                    ? "bg-inset text-secondary-foreground hover:bg-raised"
                    : "bg-inset/60 text-faint hover:bg-raised",
                !isSelected && d.today && "ring-1 ring-primary/40",
              )}
            >
              {d.letter}
            </button>
          );
        })}
      </div>
      <p className="text-sm" aria-live="polite">
        <span className="font-medium">{day.today ? "Hoy" : day.name}</span>
        <span className="text-muted-foreground"> · </span>
        <span className={cn("tabular", day.hours ? "text-secondary-foreground" : "text-faint")}>{day.hours ?? "Cerrado"}</span>
      </p>
    </div>
  );
}
