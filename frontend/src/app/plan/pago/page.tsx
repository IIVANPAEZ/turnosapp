import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { getCurrentBusiness, requireUser } from "@/lib/auth/dal";
import { signOut } from "@/lib/auth/actions";
import {
  annualSavings,
  billingPer,
  formatGs,
  formatShortDate,
  monthsLabel,
  parsePaidPlan,
  paymentInfoLink,
  paymentQuote,
  PLAN_LABELS,
  planPrice,
} from "@/lib/plans";

export const metadata: Metadata = { title: "Pagá tu plan", robots: { index: false, follow: false } };

/**
 * Pagá tu plan: después de elegir un plan pago. Los datos para transferir no se publican:
 * se piden por WhatsApp. Mientras TurnoPy no confirma el pago, el negocio sigue como estaba (prueba o plan actual).
 * El monto sale de paymentQuote: mes o año completo, solo la diferencia (Básico → Profesional) o al vencer (Profesional → Básico).
 */
export default function PaymentPage() {
  return (
    <main className="glow-marca flex min-h-screen flex-col items-center gap-8 px-4 py-8 sm:py-12">
      <div className="flex w-full max-w-xl items-center justify-between gap-4">
        <Brand />
      </div>
      <div className="w-full max-w-xl rounded-2xl border bg-card/80 p-6 shadow-[0_24px_60px_-30px_var(--shadow-strong)] backdrop-blur-sm sm:p-8">
        <Suspense fallback={<div className="h-80 animate-pulse rounded-lg bg-raised/50" aria-busy="true" />}>
          <PaymentContent />
        </Suspense>
      </div>
    </main>
  );
}

async function PaymentContent() {
  await requireUser();
  const current = await getCurrentBusiness();
  if (!current) redirect("/onboarding");
  const { name, access } = current.business;
  const plan = parsePaidPlan(current.business.requestedPlan);
  if (!plan) redirect("/plan");

  const quote = paymentQuote(plan, current.business.requestedBilling, current.business);
  const amount = formatGs(quote.amount);
  const per = billingPer(quote.billing);
  const until = access.until ? formatShortDate(access.until) : "";
  const title =
    quote.kind === "diferencia"
      ? "Pasate al Profesional"
      : quote.kind === "al-vencer"
        ? "Pasate al Básico"
        : `Pagá tu plan ${PLAN_LABELS[plan]}${quote.kind === "anual" ? " anual" : ""}`;
  const subtitle =
    quote.kind === "diferencia"
      ? `Pagás solo la diferencia${quote.months ? ` por ${quote.months === 1 ? "el mes que te queda" : `los ${monthsLabel(quote.months)} que te quedan`}` : ""}: ${amount}. Tu plan sigue venciendo el ${until} y desde ahí pagás el Profesional: ${formatGs(planPrice("profesional", quote.billing))} ${billingPer(quote.billing)}.`
      : quote.kind === "al-vencer"
        ? `Seguís con el Profesional hasta el ${until}. Desde ahí pasás al Básico, a ${amount} ${per}.`
        : quote.kind === "anual"
          ? `${amount} por año, por transferencia bancaria: 12 meses de TurnoPy y ahorrás ${formatGs(annualSavings(plan))}.`
          : `${amount} por mes, por transferencia bancaria.`;
  const steps = [
    "Escribinos por WhatsApp y te pasamos los datos para transferir.",
    quote.kind === "al-vencer"
      ? `Cuando venza tu plan, transferí ${amount} y mandanos el comprobante por el mismo chat.`
      : `Transferí ${amount} y mandanos el comprobante por el mismo chat.`,
    quote.kind === "al-vencer"
      ? "Pasamos tu negocio al Básico y te avisamos."
      : "Activamos tu plan apenas lo recibimos y te avisamos.",
  ];
  const days = access.daysLeft === 1 ? "1 día" : `${access.daysLeft} días`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-muted-foreground">{subtitle}</p>
      </div>

      <ol className="flex flex-col gap-3 text-sm">
        {steps.map((step, i) => (
          <li key={step} className="flex items-start gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft font-mono text-xs font-semibold text-primary tabular">
              {i + 1}
            </span>
            <span className="pt-0.5">{step}</span>
          </li>
        ))}
      </ol>

      <Button
        render={<a href={paymentInfoLink(plan, name, quote)} target="_blank" rel="noopener noreferrer" />}
        nativeButton={false}
        className="h-11 w-full bg-success text-[15px] text-primary-foreground hover:bg-[color-mix(in_oklch,var(--success),black_12%)]"
      >
        <MessageCircle /> Pedir los datos de pago por WhatsApp
      </Button>

      <div className="rounded-xl bg-primary-soft px-4 py-3 text-sm">
        {access.expired ? (
          <p>Cuando confirmemos tu pago se reactiva tu cuenta, con todo lo que ya cargaste.</p>
        ) : access.daysLeft != null && access.isTrial ? (
          <p>
            Mientras tanto ya podés usar TurnoPy: te quedan <span className="font-semibold">{days}</span> de prueba, con lo
            del plan Básico. {plan === "profesional" && "Lo del Profesional se activa al confirmar el pago."}
          </p>
        ) : (
          <p>Mientras tanto seguís usando TurnoPy como hasta ahora.</p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <Link href="/plan" className="text-muted-foreground hover:text-foreground hover:underline">
          Cambiar de plan
        </Link>
        {access.expired ? (
          <form action={signOut}>
            <button type="submit" className="font-medium text-foreground hover:text-primary">
              Cerrar sesión
            </button>
          </form>
        ) : (
          <Button render={<Link href="/dashboard" />} nativeButton={false} variant="outline">
            Ir a mi panel
          </Button>
        )}
      </div>
    </div>
  );
}
