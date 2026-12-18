import Link from "next/link";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { getCurrentBusiness } from "@/lib/auth/dal";
import { PAID_WARNING_DAYS, PLAN_LABELS, TRIAL_URGENT_DAYS } from "@/lib/plans";

/**
 * Aviso arriba del panel:
 *  - eligió un plan pago y falta confirmar el pago → "Esperando la confirmación de tu pago";
 *  - en la prueba → días que quedan (siempre);
 *  - plan pago por vencer → días que quedan (solo al final).
 * Sin vencimiento ni pago pendiente no muestra nada. Vencido no llega acá: requireBusiness() manda a /plan.
 */
export async function TrialBanner() {
  const current = await getCurrentBusiness();
  if (!current) return null;
  const { access, requestedPlan } = current.business;
  if (access.expired) return null;
  const days = access.daysLeft === 1 ? "1 día" : `${access.daysLeft} días`;

  if (requestedPlan) {
    return (
      <Bar urgent={access.daysLeft != null && access.daysLeft <= TRIAL_URGENT_DAYS} href="/plan/pago" action="Ver cómo pagar">
        Esperando la confirmación de tu pago del plan <span className="font-semibold">{PLAN_LABELS[requestedPlan]}</span>.
        {access.daysLeft != null && (
          <>
            {" "}
            {access.isTrial ? "Mientras tanto te quedan" : "Tu plan actual vence en"} {days}
            {access.isTrial && " de prueba"}.
          </>
        )}
      </Bar>
    );
  }

  if (access.daysLeft == null) return null;
  const { daysLeft, isTrial } = access;
  if (!isTrial && daysLeft > PAID_WARNING_DAYS) return null;

  return (
    <Bar
      urgent={daysLeft <= (isTrial ? TRIAL_URGENT_DAYS : PAID_WARNING_DAYS)}
      href="/plan"
      action={isTrial ? "Elegir plan" : "Renovar"}
    >
      {isTrial ? (
        <>
          {daysLeft === 1 ? "Te queda " : "Te quedan "}
          <span className="font-semibold">{days}</span> de prueba gratis.
        </>
      ) : (
        <>
          Tu plan vence en <span className="font-semibold">{days}</span>.
        </>
      )}
    </Bar>
  );
}

function Bar({
  urgent,
  href,
  action,
  children,
}: {
  urgent: boolean;
  href: string;
  action: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b px-[max(1rem,env(safe-area-inset-left))] py-2 text-sm md:px-8",
        urgent ? "border-warning/30 bg-warning-soft" : "border-primary/15 bg-primary-soft",
      )}
    >
      <Clock className={cn("size-4 shrink-0", urgent ? "text-warning" : "text-primary")} aria-hidden="true" />
      <p className="min-w-0 flex-1">{children}</p>
      <Link
        href={href}
        className={cn(
          "inline-flex h-8 items-center rounded-lg px-3 text-[13px] font-medium transition-colors",
          urgent
            ? "bg-primary text-primary-foreground hover:bg-primary/90"
            : "text-primary ring-1 ring-primary/30 hover:bg-primary/10",
        )}
      >
        {action}
      </Link>
    </div>
  );
}
