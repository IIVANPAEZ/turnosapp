"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { MONTHS_SHORT, WEEKDAYS_LONG, WEEKDAYS_SHORT, weekdayOf } from "@/lib/time/zone";

/** Piezas compartidas por la reserva online y "Mi turno". */

/** Barra fija abajo: lo elegido + la acción principal. Sólida y con sombra, para que se note. */
export function BottomBar({
  title,
  subtitle,
  className,
  children,
}: {
  title: string;
  subtitle: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("fixed inset-x-0 bottom-0 z-20 border-t bg-card shadow-[0_-10px_30px_-14px_rgb(15_23_42/0.25)]", className)}>
      <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{title}</p>
          <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

/**
 * Celular: una columna (el negocio va arriba, en el encabezado).
 * Pantalla grande: columna izquierda fija al bajar (`aside`: el negocio y "Tu reserva") y los pasos a la derecha.
 */
export function PublicColumns({ aside, children }: { aside?: React.ReactNode; children: React.ReactNode }) {
  // Sin columna izquierda: una sola columna centrada también en pantalla grande.
  if (!aside) return <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-5">{children}</div>;
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4 px-4 pt-5 lg:max-w-6xl lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-8 lg:px-8 lg:pt-8">
      <aside className="hidden lg:sticky lg:top-6 lg:flex lg:flex-col lg:gap-4">{aside}</aside>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </div>
  );
}

/** Botón principal de la barra de abajo. Apagado, dice lo que falta ("Elegí un horario"). */
export function BarButton({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      {...props}
      className={cn(
        "flex h-12 shrink-0 items-center gap-2 rounded-xl bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-[color-mix(in_oklch,var(--primary),black_12%)]",
        "disabled:bg-raised disabled:text-muted-foreground",
        className,
      )}
    />
  );
}

/** "Paso 2 de 3" + barra de progreso. */
export function StepProgress({ step, total, label }: { step: number; total: number; label: string }) {
  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold text-primary">
          Paso {step} de {total}
        </span>
        <span className="text-muted-foreground">{label}</span>
      </p>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }} aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cn("h-1.5 rounded-full", i < step ? "bg-primary" : "bg-raised")} />
        ))}
      </div>
    </div>
  );
}

type StepState = "active" | "done" | "todo";

/**
 * Un paso del recorrido en su propia tarjeta blanca.
 * - active: abierto, número en azul.
 * - done: cerrado en una línea con ✓ verde, lo elegido y "Cambiar".
 * - todo: gris, todavía no se puede usar.
 */
export function StepCard({
  n,
  title,
  state,
  summary,
  onEdit,
  editLabel = "Cambiar",
  id,
  children,
}: {
  n: number;
  title: string;
  state: StepState;
  /** Lo elegido, para el paso hecho ("Barba · 30 min · ₲ 40.000"). */
  summary?: React.ReactNode;
  onEdit?: () => void;
  editLabel?: string;
  id?: string;
  children?: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-4 rounded-2xl bg-card ring-1 transition-shadow",
        state === "active" ? "ring-primary/30 shadow-[0_8px_30px_-18px_rgb(30_64_175/0.45)]" : "ring-border",
        state === "todo" && "bg-card/60",
      )}
    >
      <div className={cn("flex items-center gap-3 px-4 py-3.5 sm:px-5", state === "active" && "pb-1 sm:pb-1")}>
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
            state === "active" && "bg-primary text-primary-foreground",
            state === "done" && "bg-success text-primary-foreground",
            state === "todo" && "bg-inset text-faint",
          )}
          aria-hidden="true"
        >
          {state === "done" ? <Check className="size-4" strokeWidth={3} /> : n}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className={cn("text-base font-semibold", state === "todo" && "text-faint")}>{title}</h2>
          {state === "done" && summary && <p className="truncate text-sm text-muted-foreground">{summary}</p>}
        </div>
        {state === "done" && onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="shrink-0 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft"
          >
            {editLabel}
          </button>
        )}
      </div>
      {state === "active" && <div className="px-4 pt-3 pb-4 sm:px-5 sm:pb-5">{children}</div>}
    </section>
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
    "flex size-10 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-card text-foreground transition-colors hover:bg-inset disabled:pointer-events-none disabled:opacity-30";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <button type="button" className={arrow} disabled={week <= 0} onClick={() => onWeek(week - 1)} aria-label="Semana anterior">
          <ChevronLeft className="size-5" />
        </button>
        <div className="min-w-0 flex-1 text-center" aria-live="polite">
          <p className="text-[15px] font-semibold">{title}</p>
          <p className="text-sm text-muted-foreground">{range}</p>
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
          const full = known && count === 0;
          const disabled = outside || !known || full;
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
                "flex min-w-0 flex-col items-center rounded-xl border px-0.5 pt-2 pb-1.5 transition-colors",
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : disabled
                    ? "border-transparent bg-transparent"
                    : "border-line-strong bg-card hover:border-primary/60 hover:bg-primary-soft",
              )}
            >
              <span
                className={cn(
                  "text-[11px] font-medium",
                  selected ? "text-primary-foreground/85" : disabled ? "text-faint" : "text-muted-foreground",
                )}
              >
                {d === today ? "Hoy" : WEEKDAYS_SHORT[weekdayOf(d)]}
              </span>
              <span
                className={cn(
                  "text-lg leading-tight font-semibold tabular",
                  disabled && !selected && "text-faint line-through decoration-faint/60",
                )}
              >
                {Number(d.slice(8, 10))}
              </span>
              <span
                className={cn(
                  "mt-0.5 text-[10px] leading-tight font-medium whitespace-nowrap",
                  selected ? "text-primary-foreground" : full ? "text-faint" : "text-success",
                )}
                aria-hidden="true"
              >
                {outside ? " " : !known ? (loading ? "…" : " ") : count ? `${count} libres` : "lleno"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Título con número, para pantallas que no usan StepCard. */
export function StepTitle({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-2.5 text-base font-semibold">
      <span className="flex size-7 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
        {n}
      </span>
      {title}
    </h2>
  );
}

/** Bloque de fecha (día corto / número / mes). */
export function DateBadge({ date, className }: { date: string; className?: string }) {
  return (
    <div className={cn("flex w-14 shrink-0 flex-col items-center rounded-xl bg-primary-soft py-2 text-primary", className)}>
      <span className="text-[11px] font-semibold uppercase">{WEEKDAYS_SHORT[weekdayOf(date)]}</span>
      <span className="text-xl leading-tight font-semibold tabular">{Number(date.slice(8, 10))}</span>
      <span className="text-[11px]">{MONTHS_SHORT[Number(date.slice(5, 7)) - 1]}</span>
    </div>
  );
}
