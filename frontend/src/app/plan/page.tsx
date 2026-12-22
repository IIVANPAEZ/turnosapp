import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Check, Clock } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { PLANS } from "@/components/landing/sections";
import { BillingSwitch } from "@/components/plan/billing-switch";
import { ChoosePlanButton } from "@/components/plan/choose-plan-button";
import { PlanPrice } from "@/components/plan/plan-price";
import { getCurrentBusiness, requireUser } from "@/lib/auth/dal";
import { signOut } from "@/lib/auth/actions";
import {
  formatGs,
  formatShortDate,
  monthsLabel,
  PAID_PLANS,
  parseBilling,
  parsePaidPlan,
  paymentQuote,
  PLAN_LABELS,
  TRIAL_DAYS,
  type Billing,
  type PaidPlan,
} from "@/lib/plans";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Elegí tu plan", robots: { index: false, follow: false } };

/**
 * Elegí tu plan. Se llega:
 *  - después del alta del negocio (?bienvenida=1, con ?plan= si lo eligió en la landing);
 *  - desde el aviso de la prueba ("Elegir plan") o del plan por vencer ("Renovar");
 *  - con la prueba / el plan vencido: requireBusiness() manda acá desde cualquier pantalla del panel.
 * Un plan pago queda pendiente (requested_plan, con requested_billing) y lleva a /plan/pago; la prueba vuelve al panel.
 * Mensual / Anual va en la URL (?pago=anual): arranca en lo que eligió en la landing, lo pendiente o cómo paga hoy.
 */
export default function PlanPage({ searchParams }: PageProps<"/plan">) {
  return (
    <main className="glow-marca flex min-h-screen flex-col items-center gap-8 px-4 py-8 sm:py-12">
      <div className="flex w-full max-w-5xl items-center justify-between gap-4">
        <Brand />
      </div>
      <Suspense fallback={<PlanSkeleton />}>
        <PlanContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

type Card = {
  key: PaidPlan | "prueba";
  name: string;
  pitch: string;
  features: string[];
};

const TRIAL_CARD: Card = {
  key: "prueba",
  name: "Prueba gratis",
  pitch: `Usalo ${TRIAL_DAYS} días sin pagar nada.`,
  features: ["Todo lo del Básico", "Sin tarjeta ni compromiso", "Al terminar elegís si seguir"],
};

const PAID_CARDS: Card[] = PAID_PLANS.map((key) => {
  const p = PLANS.find((x) => x.name === PLAN_LABELS[key])!;
  return { key, name: p.name, pitch: p.pitch, features: p.features };
});

async function PlanContent({ searchParams }: { searchParams: PageProps<"/plan">["searchParams"] }) {
  await requireUser();
  const current = await getCurrentBusiness();
  if (!current) redirect("/onboarding");
  const { plan, access, requestedPlan } = current.business;
  const params = await searchParams;
  // Mensual / Anual: el de la URL; si no, el del pedido pendiente o cómo paga el plan vigente.
  const billing: Billing = params.pago
    ? parseBilling(params.pago)
    : requestedPlan
      ? current.business.requestedBilling
      : (current.business.billing ?? "mensual");
  const billingHref = (b: Billing) => {
    const q = new URLSearchParams();
    if (params.bienvenida === "1") q.set("bienvenida", "1");
    const p = parsePaidPlan(params.plan);
    if (p) q.set("plan", p);
    q.set("pago", b);
    return `/plan?${q}`;
  };
  const welcome = params.bienvenida === "1";
  // Plan marcado: el que eligió en la landing, el pendiente o (si ya paga) el actual.
  const paidCurrent = !access.isTrial && !access.expired && plan !== "empresa" ? plan : null;
  const selected = parsePaidPlan(params.plan) ?? requestedPlan ?? paidCurrent ?? null;
  const days = access.daysLeft === 1 ? "1 día" : `${access.daysLeft} días`;

  const title = access.expired
    ? access.isTrial
      ? "Tu prueba gratis terminó"
      : "Tu plan venció"
    : welcome
      ? "¡Tu negocio está listo! Elegí cómo seguir"
      : "Elegí tu plan";
  const detail = access.expired
    ? "Tus turnos, clientes y servicios siguen guardados. Elegí un plan y seguí donde lo dejaste."
    : welcome
      ? `Probalo gratis ${TRIAL_DAYS} días o elegí un plan ahora. Si elegís uno pago, ya lo podés usar mientras confirmamos tu transferencia.`
      : access.daysLeft != null
        ? `${access.isTrial ? "Tu prueba gratis termina" : "Tu plan vence"} en ${days}. Elegí tu plan para seguir sin cortes.`
        : `Estás en el plan ${PLAN_LABELS[plan]}. Si querés cambiarlo, elegí otro.`;

  // Cambio de plan con uno pago vigente: Básico → Profesional paga la diferencia; Profesional → Básico, al vencer.
  const note = (key: Card["key"]) => {
    if (key === "prueba" || key === paidCurrent) return null;
    const quote = paymentQuote(key, billing, current.business);
    const until = access.until ? formatShortDate(access.until) : "";
    if (quote.kind === "diferencia") {
      const months = quote.months ? ` por ${quote.months === 1 ? "el mes que te queda" : `los ${monthsLabel(quote.months)} que te quedan`}` : "";
      return `Pagás solo la diferencia${months}: ${formatGs(quote.amount)}. Tu vencimiento sigue el ${until}.`;
    }
    if (quote.kind === "al-vencer") return `Seguís con tu plan actual hasta el ${until} y después pasás a este.`;
    return null;
  };

  const showTrial = access.isTrial && !access.expired;
  const cards = showTrial ? [TRIAL_CARD, ...PAID_CARDS] : PAID_CARDS;

  return (
    <div className="flex w-full max-w-5xl flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        <p className="max-w-[65ch] text-muted-foreground">{detail}</p>
      </div>

      {requestedPlan && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-warning-soft px-4 py-3 text-sm ring-1 ring-warning/30">
          <Clock className="size-4 shrink-0 text-warning" aria-hidden="true" />
          <p className="min-w-0 flex-1">
            Elegiste el plan <span className="font-semibold">{PLAN_LABELS[requestedPlan]}</span>
            {current.business.requestedBilling === "anual" && " con pago anual"} y estamos esperando tu pago.
          </p>
          <Link href="/plan/pago" className="font-medium text-primary hover:underline">
            Ver cómo pagar
          </Link>
        </div>
      )}

      <div className="-mb-3">
        <BillingSwitch value={billing} hrefs={{ mensual: billingHref("mensual"), anual: billingHref("anual") }} />
      </div>

      <div className={cn("grid gap-5", cards.length === 3 ? "md:grid-cols-3" : "sm:grid-cols-2")}>
        {cards.map((c) => {
          const isSelected = c.key === selected;
          const badge =
            c.key !== "prueba" && c.key === requestedPlan
              ? "Pendiente de pago"
              : c.key === paidCurrent
                ? "Tu plan actual"
                : isSelected
                  ? "Elegiste este"
                  : null;
          const label =
            c.key === "prueba"
              ? welcome
                ? "Empezar la prueba gratis"
                : "Seguir con la prueba"
              : c.key === paidCurrent
                ? `Renovar ${c.name}`
                : `Elegir ${c.name}`;
          return (
            <section
              key={c.key}
              className={cn(
                "relative flex flex-col rounded-2xl bg-card p-6 ring-1 sm:p-7",
                isSelected ? "shadow-[0_24px_60px_-28px_var(--shadow-strong)] ring-2 ring-primary" : "ring-border",
              )}
            >
              {badge && (
                <span className="absolute -top-3 left-6 rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
                  {badge}
                </span>
              )}
              <h2 className="text-lg font-semibold">{c.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{c.pitch}</p>
              {c.key === "prueba" ? (
                <div className="mt-5">
                  <p className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-semibold tracking-tight tabular">Gs. 0</span>
                    <span className="text-sm text-muted-foreground">por {TRIAL_DAYS} días</span>
                  </p>
                  <p className="mt-1 min-h-10 text-sm text-muted-foreground tabular">
                    {access.until ? `Hasta el ${formatShortDate(access.until)}` : "Sin tarjeta"}
                  </p>
                </div>
              ) : (
                <PlanPrice plan={c.key} billing={billing} />
              )}
              <ul className="mt-6 flex flex-1 flex-col gap-2.5">
                {c.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
              {note(c.key) && <p className="mt-5 text-sm text-primary">{note(c.key)}</p>}
              <ChoosePlanButton
                plan={c.key === "prueba" ? null : c.key}
                billing={billing}
                label={label}
                primary={isSelected || (!selected && c.key === "prueba")}
              />
            </section>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[65ch]">
          Pagás por mes o por año, por transferencia: te pasamos los datos por WhatsApp y activamos tu plan apenas la recibimos.
          {access.expired && " Mientras tanto, tus reservas online están pausadas."}
        </p>
        {access.expired ? (
          <form action={signOut}>
            <button type="submit" className="font-medium text-foreground hover:text-primary">
              Cerrar sesión
            </button>
          </form>
        ) : (
          !welcome && (
            <Link href="/dashboard" className="font-medium text-foreground hover:text-primary">
              Volver al panel
            </Link>
          )
        )}
      </div>
    </div>
  );
}

function PlanSkeleton() {
  return (
    <div className="flex w-full max-w-5xl animate-pulse flex-col gap-8" aria-busy="true">
      <div className="flex flex-col gap-2">
        <div className="h-8 w-1/2 rounded bg-raised" />
        <div className="h-4 w-2/3 rounded bg-raised/60" />
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        <div className="h-96 rounded-2xl bg-card ring-1 ring-border" />
        <div className="h-96 rounded-2xl bg-card ring-1 ring-border" />
        <div className="h-96 rounded-2xl bg-card ring-1 ring-border" />
      </div>
    </div>
  );
}
