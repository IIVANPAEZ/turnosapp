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
 * El horario de la semana como lista ordenada (lunes a domingo), con hoy destacado.
 * Días cerrados en gris. Responde "¿cuándo atienden?" de un vistazo, sin tocar nada.
 */
export function HoursList({ days, className }: { days: DayHours[]; className?: string }) {
  return (
    <ul aria-label="Horario de atención" className={cn("flex flex-col text-sm", className)}>
      {days.map((d) => (
        <li
          key={d.weekday}
          aria-current={d.today ? "date" : undefined}
          className={cn(
            "flex items-baseline justify-between gap-4 rounded-lg px-2.5 py-1.5",
            d.today && "bg-primary-soft/60",
          )}
        >
          <span className={cn(d.today ? "font-semibold text-foreground" : "text-secondary-foreground", !d.hours && "text-faint")}>
            {d.name}
            {d.today && <span className="ml-1.5 text-xs font-semibold text-primary">Hoy</span>}
          </span>
          <span className={cn("text-right tabular", d.hours ? (d.today ? "font-medium text-foreground" : "text-secondary-foreground") : "text-faint")}>
            {d.hours ?? "Cerrado"}
          </span>
        </li>
      ))}
    </ul>
  );
}
