"use client";

import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { MONTHS_LONG, MONTHS_SHORT, WEEKDAYS_LONG, WEEKDAYS_SHORT, weekdayOf } from "@/lib/time/zone";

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

export type StepState = "active" | "done" | "todo";

/**
 * Indicador de pasos de la reserva: número (✓ si está hecho), nombre y una línea que los une.
 * - active: número azul y nombre en negrita (el único que resalta);
 * - done: ✓ en azul suave; si se puede volver, el paso entero es un botón ("Cambiar");
 * - todo: gris.
 */
export function Stepper({
  steps,
  className,
}: {
  steps: { label: string; state: StepState; onSelect?: () => void }[];
  className?: string;
}) {
  return (
    <nav aria-label="Pasos de la reserva" className={className}>
      <ol className="flex items-center gap-2 sm:gap-3">
        {steps.map((step, i) => {
          const content = (
            <>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold tabular transition-colors",
                  step.state === "active" && "bg-primary text-primary-foreground shadow-[0_4px_12px_-4px_rgb(30_64_175/0.6)]",
                  step.state === "done" && "bg-primary-soft text-primary",
                  step.state === "todo" && "bg-card text-faint ring-1 ring-border",
                )}
              >
                {step.state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
              </span>
              <span
                className={cn(
                  "truncate text-sm",
                  // Celular: solo el nombre del paso actual (los demás, número o ✓).
                  step.state !== "active" && "sr-only sm:not-sr-only",
                  step.state === "active" && "font-semibold text-foreground",
                  step.state === "done" && "font-medium text-secondary-foreground",
                  step.state === "todo" && "text-faint",
                )}
              >
                <span className="sr-only">
                  Paso {i + 1} de {steps.length}
                  {step.state === "done" ? " (listo)" : ""}:{" "}
                </span>
                {step.label}
              </span>
            </>
          );
          return (
            <li
              key={step.label}
              aria-current={step.state === "active" ? "step" : undefined}
              className={cn("flex min-w-0 items-center gap-2 sm:gap-3", i < steps.length - 1 && "flex-1")}
            >
              {step.onSelect ? (
                <button
                  type="button"
                  onClick={step.onSelect}
                  title="Cambiar"
                  className="-mx-1.5 flex min-w-0 items-center gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-primary-soft/60"
                >
                  {content}
                </button>
              ) : (
                <span className="flex min-w-0 items-center gap-2">{content}</span>
              )}
              {i < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn("h-px min-w-3 flex-1 rounded-full", step.state === "done" ? "bg-primary/40" : "bg-border")}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * El paso actual en su tarjeta: "Paso 2 de 3", el título y, si hay, lo ya elegido (`context`) con "Cambiar".
 * `stepKey` cambia con el paso: la tarjeta entra con un fundido corto (sin moverse de lugar).
 */
export function StepPanel({
  step,
  total,
  title,
  context,
  footer,
  children,
}: {
  step: number;
  total: number;
  title: string;
  context?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      key={step}
      aria-labelledby={`paso-${step}-titulo`}
      className="animate-in rounded-2xl bg-card shadow-[var(--card-shadow)] ring-1 ring-border duration-300 fade-in slide-in-from-bottom-1"
    >
      <header className="flex flex-col gap-1 px-5 pt-5 sm:px-6 sm:pt-6">
        <p className="text-xs font-medium text-muted-foreground">
          Paso {step} de {total}
        </p>
        <h2 id={`paso-${step}-titulo`} className="text-lg leading-snug font-semibold tracking-tight sm:text-xl">
          {title}
        </h2>
        {context}
      </header>
      <div className="px-5 pt-4 pb-5 sm:px-6 sm:pb-6">
        {children}
        {footer}
      </div>
    </section>
  );
}

/** Lo ya elegido, arriba del paso: "Barba · 30 min · ₲ 40.000   Cambiar". */
export function StepContext({ children, onEdit }: { children: React.ReactNode; onEdit?: () => void }) {
  return (
    <div className="mt-2 flex items-center gap-3 rounded-xl bg-inset/70 py-2 pr-2 pl-3 text-sm">
      <p className="min-w-0 flex-1 truncate text-secondary-foreground">{children}</p>
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          className="shrink-0 rounded-lg px-2.5 py-1 text-sm font-semibold text-primary transition-colors hover:bg-card"
        >
          Cambiar
        </button>
      )}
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
    "flex size-9 shrink-0 items-center justify-center rounded-lg border bg-card text-foreground transition-colors hover:border-line-strong hover:bg-inset disabled:pointer-events-none disabled:opacity-30";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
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
                  ? "border-primary bg-primary text-primary-foreground shadow-[0_6px_16px_-8px_rgb(30_64_175/0.7)]"
                  : disabled
                    ? "border-transparent bg-transparent"
                    : "border-border bg-card hover:border-primary/50 hover:bg-primary-soft/60",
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
                  // Verde: hay lugar · naranja: quedan pocos (3 o menos) · gris: lleno.
                  selected ? "text-primary-foreground" : full ? "text-faint" : count && count <= 3 ? "text-warning" : "text-success",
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

/**
 * Horarios libres de un día, separados en MAÑANA / TARDE ("N horarios"); el elegido relleno azul.
 * Lo usan la reserva y "Cambiar horario" de Mi turno.
 */
export function SlotGrid({ slots, selected, onSelect }: { slots: string[]; selected: string | null; onSelect: (slot: string) => void }) {
  const groups = [
    ["Mañana", slots.filter((s) => s < "13:00")],
    ["Tarde", slots.filter((s) => s >= "13:00")],
  ] as const;
  return (
    <>
      {groups.map(([label, list]) =>
        list.length ? (
          <div key={label} className="flex flex-col gap-2.5">
            <p className="flex items-baseline gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {label}
              <span className="font-medium tracking-normal normal-case text-faint">
                {list.length === 1 ? "1 horario" : `${list.length} horarios`}
              </span>
            </p>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {list.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => onSelect(slot)}
                  aria-pressed={selected === slot}
                  className={cn(
                    "h-11 rounded-xl border text-[15px] font-semibold tabular transition-colors",
                    selected === slot
                      ? "border-primary bg-primary text-primary-foreground shadow-[0_6px_16px_-8px_rgb(30_64_175/0.7)]"
                      : "border-border bg-card hover:border-primary/50 hover:bg-primary-soft/60",
                  )}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
        ) : null,
      )}
    </>
  );
}

/** "Hoy 22 de diciembre" / "Viernes 25 de diciembre": título de los horarios de un día. */
export function dayTitle(day: string, today: string) {
  return `${day === today ? "Hoy" : WEEKDAYS_LONG[weekdayOf(day)]} ${Number(day.slice(8, 10))} de ${MONTHS_LONG[Number(day.slice(5, 7)) - 1]}`;
}
