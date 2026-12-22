import { CalendarCheck2, Check, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Piezas en miniatura de la página de reservas y de Mi turno, para las muestras de la landing.
 * Copian el diseño real (`booking-flow.tsx`, `booking-parts.tsx`, `turn-view.tsx`) a escala chica:
 * si cambia la página de reservas, cambiar también acá. Solo dibujan: nada es interactivo.
 */

export type MockService = { name: string; minutes: string; price: string; from?: boolean };

/** Marco de celular: borde oscuro, isla arriba y la pantalla con el fondo de la app. */
export function PhoneFrame({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "relative w-[15.5rem] rounded-[2.4rem] bg-foreground p-[7px] shadow-[0_40px_80px_-30px_var(--shadow-strong),0_0_0_1px_rgb(255_255_255/0.08)_inset]",
        className,
      )}
      aria-hidden="true"
    >
      <div className="relative h-[30rem] overflow-hidden rounded-[2rem] bg-background text-left text-foreground">
        <span className="absolute top-2 left-1/2 z-10 h-[18px] w-20 -translate-x-1/2 rounded-full bg-foreground" />
        {children}
      </div>
    </div>
  );
}

/** Encabezado compacto del negocio (como `BusinessHeader`). */
export function MockHeader({ name, category, initial }: { name: string; category: string; initial: string }) {
  return (
    <div className="flex items-center gap-2.5 border-b bg-card px-3.5 pt-9 pb-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft font-heading text-sm font-semibold text-primary ring-1 ring-border">
        {initial}
      </span>
      <div className="min-w-0 leading-tight">
        <p className="truncate font-heading text-[13px] font-semibold">{name}</p>
        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
          <span className="truncate">{category}</span>
          <span className="text-faint">·</span>
          <span className="size-1.5 shrink-0 rounded-full bg-success" />
          <span className="shrink-0 font-medium text-success">Abierto</span>
        </p>
      </div>
    </div>
  );
}

/** Indicador de pasos (como `Stepper`): ✓ hechos, el actual en azul con su nombre, los que faltan en gris. */
export function MockStepper({ current, labels = ["Servicio", "Día y horario", "Tus datos"] }: { current: number; labels?: string[] }) {
  return (
    <div className="flex items-center gap-1.5 px-3.5 pt-3">
      {labels.map((label, i) => {
        const n = i + 1;
        const state = n === current ? "active" : n < current ? "done" : "todo";
        return (
          <div key={label} className={cn("flex min-w-0 items-center gap-1.5", i < labels.length - 1 && "flex-1")}>
            <span
              className={cn(
                "flex size-[18px] shrink-0 items-center justify-center rounded-full text-[9px] font-semibold transition-colors duration-300",
                state === "active" && "bg-primary text-primary-foreground",
                state === "done" && "bg-primary-soft text-primary",
                state === "todo" && "bg-card text-faint ring-1 ring-border",
              )}
            >
              {state === "done" ? <Check className="size-2.5" strokeWidth={3.5} /> : n}
            </span>
            {state === "active" && <span className="truncate text-[10px] font-semibold">{label}</span>}
            {i < labels.length - 1 && (
              <span className={cn("h-px min-w-2 flex-1 transition-colors duration-300", state === "done" ? "bg-primary/40" : "bg-border")} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Tarjeta del paso actual (como `StepPanel`). */
export function MockPanel({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <div className="mx-3 mt-2.5 rounded-2xl bg-card p-3 shadow-[var(--card-shadow)] ring-1 ring-border">
      <p className="text-[9px] font-medium text-muted-foreground">Paso {step} de 3</p>
      <p className="font-heading text-[13px] font-semibold tracking-tight">{title}</p>
      <div className="mt-2.5">{children}</div>
    </div>
  );
}

/** Un servicio para elegir (como `ServiceOption`). */
export function MockServiceRow({ service: s, selected }: { service: MockService; selected?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-xl border px-2.5 py-2 transition-colors duration-300",
        selected ? "border-primary bg-primary-soft/50 ring-1 ring-primary" : "border-border bg-card",
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[11px] font-semibold">{s.name}</span>
        <span className="mt-0.5 flex items-center gap-1 text-[9px] text-muted-foreground">
          <Clock className="size-2.5" /> {s.minutes}
        </span>
      </span>
      <span className="shrink-0 text-right leading-none">
        {s.from && <span className="block text-[8px] text-muted-foreground">desde</span>}
        <span className="text-[11px] font-semibold tabular">{s.price}</span>
      </span>
      <span
        className={cn(
          "flex size-3.5 shrink-0 items-center justify-center rounded-full border transition-colors duration-300",
          selected ? "border-primary bg-primary text-primary-foreground" : "border-line-strong",
        )}
      >
        {selected && <Check className="size-2" strokeWidth={4} />}
      </span>
    </div>
  );
}

/** Lo ya elegido con "Cambiar" (como `StepContext`). */
export function MockContext({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center gap-2 rounded-lg bg-inset/70 px-2 py-1.5 text-[10px]">
      <span className="min-w-0 flex-1 truncate text-secondary-foreground">{children}</span>
      <span className="font-semibold text-primary">Cambiar</span>
    </div>
  );
}

/** Semana (como `WeekPicker`): el día elegido relleno azul, los demás con "N libres". */
export function MockWeek({ days, selected }: { days: { short: string; n: number; free: string }[]; selected: number | null }) {
  return (
    <div className="grid grid-cols-5 gap-1">
      {days.map((d, i) => (
        <span
          key={d.short + d.n}
          className={cn(
            "flex flex-col items-center rounded-lg border pt-1 pb-0.5 leading-tight transition-colors duration-300",
            i === selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
          )}
        >
          <span className={cn("text-[8px]", i === selected ? "text-primary-foreground/80" : "text-muted-foreground")}>{d.short}</span>
          <span className="text-[12px] font-semibold tabular">{d.n}</span>
          <span className={cn("text-[7px]", i === selected ? "text-primary-foreground/80" : "text-success")}>{d.free}</span>
        </span>
      ))}
    </div>
  );
}

/** Horarios (como `SlotGrid`): TARDE · N horarios y la grilla; el elegido relleno azul. */
export function MockSlots({ label, slots, selected, className }: { label: string; slots: string[]; selected: string | null; className?: string }) {
  return (
    <div className={className}>
      <p className="text-[8px] font-semibold tracking-wide text-muted-foreground uppercase">
        {label} <span className="font-medium tracking-normal normal-case text-faint">{slots.length} horarios</span>
      </p>
      <div className="mt-1.5 grid grid-cols-3 gap-1">
        {slots.map((s) => (
          <span
            key={s}
            className={cn(
              "rounded-lg border py-1.5 text-center text-[10px] font-semibold tabular transition-colors duration-300",
              s === selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
            )}
          >
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Un campo del formulario de datos. */
export function MockField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[9px] font-medium">{label}</p>
      <p className="mt-0.5 rounded-lg border border-input bg-card px-2 py-1.5 text-[10px]">{value}</p>
    </div>
  );
}

/** Botón principal a lo ancho. */
export function MockButton({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "flex h-8 items-center justify-center gap-1.5 rounded-lg bg-primary text-[11px] font-semibold text-primary-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Confirmación (como `SuccessScreen`): ✓ en su halo, título, etiqueta, resumen y Ver mi turno. */
export function MockSuccess({ facts, pending }: { facts: [string, string][]; pending?: boolean }) {
  return (
    <div className="mx-3 mt-3 overflow-hidden rounded-2xl bg-card shadow-[var(--card-shadow)] ring-1 ring-border">
      <div className="flex flex-col items-center gap-1.5 px-3 pt-4 pb-3 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-success-soft">
          <span className="flex size-7 items-center justify-center rounded-full bg-success text-primary-foreground">
            <Check className="size-4" strokeWidth={3} />
          </span>
        </span>
        <p className="font-heading text-[13px] leading-tight font-semibold">¡Listo, tu turno está reservado!</p>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[9px] font-semibold",
            pending ? "bg-primary-soft text-primary" : "bg-success-soft text-success",
          )}
        >
          {pending ? "Por confirmar" : "Confirmado"}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t bg-inset/40 px-3 py-2.5">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-[8px] text-muted-foreground">{label}</dt>
            <dd className="truncate text-[11px] font-semibold tabular">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="border-t p-3">
        <MockButton>
          <CalendarCheck2 className="size-3.5" /> Ver mi turno
        </MockButton>
      </div>
    </div>
  );
}
