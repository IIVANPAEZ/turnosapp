import { ANNUAL_FREE_MONTHS, annualSavings, billingPer, formatGs, planPrice, type Billing, type PaidPlan } from "@/lib/plans";

/**
 * Precio de un plan pago en la tarjeta (landing y "Elegí tu plan"). Debajo, siempre dos renglones, para que las
 * tarjetas no salten al cambiar Mensual / Anual:
 *  - mensual: "Gs. 79.000 por mes" y debajo la oferta del año;
 *  - anual:   "Gs. 790.000 por año" y debajo cuánto sale por mes y cuánto se ahorra (en verde: es plata que queda).
 */
export function PlanPrice({ plan, billing }: { plan: PaidPlan; billing: Billing }) {
  const annual = billing === "anual";
  return (
    <div className="mt-5">
      <p className="flex items-baseline gap-1.5">
        <span className="text-3xl font-semibold tracking-tight tabular">{formatGs(planPrice(plan, billing))}</span>
        <span className="text-sm text-muted-foreground">{billingPer(billing)}</span>
      </p>
      {/* Siempre dos renglones de alto: la tarjeta no salta al cambiar Mensual / Anual. */}
      <p className="mt-1 min-h-10 text-sm text-muted-foreground tabular">
        {annual ? (
          <>
            Sale {formatGs(Math.round(planPrice(plan, "anual") / 12))} por mes
            <br />
            <span className="font-medium text-success">Ahorrás {formatGs(annualSavings(plan))}</span>
          </>
        ) : (
          <>
            o {formatGs(planPrice(plan, "anual"))} por año,
            <br />
            con {ANNUAL_FREE_MONTHS} meses gratis
          </>
        )}
      </p>
    </div>
  );
}
