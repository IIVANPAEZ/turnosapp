import { CircleAlert, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { BASIC_LIMIT_WARNING, BASIC_MONTHLY_LIMIT, upgradeLink } from "@/lib/plans";

/** Inicio (plan Básico): aviso al acercarse o llegar a los turnos del mes. */
export function PlanLimitNotice({ used, businessName }: { used: number; businessName: string }) {
  if (used < BASIC_LIMIT_WARNING) return null;
  const full = used >= BASIC_MONTHLY_LIMIT;
  const left = BASIC_MONTHLY_LIMIT - used;
  return (
    <section
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl px-4 py-3 ring-1",
        full ? "bg-destructive/8 ring-destructive/25" : "bg-warning-soft ring-warning/30",
      )}
    >
      <CircleAlert className={cn("size-5 shrink-0", full ? "text-destructive" : "text-warning")} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {full
            ? `Llegaste a los ${BASIC_MONTHLY_LIMIT} turnos de este mes`
            : `Te ${left === 1 ? "queda 1 turno" : `quedan ${left} turnos`} este mes`}
        </p>
        <p className="text-sm text-muted-foreground">
          {full
            ? "Las reservas online se pausaron hasta el mes que viene. Los turnos que cargás vos siguen funcionando."
            : `Tu plan Básico incluye ${BASIC_MONTHLY_LIMIT} turnos por mes. Al llegar, se pausan las reservas online.`}{" "}
          Con Profesional no tenés límite.
        </p>
      </div>
      <a
        href={upgradeLink(businessName)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <MessageCircle className="size-4" /> Pasar a Profesional
      </a>
    </section>
  );
}
