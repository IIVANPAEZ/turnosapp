"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BillingSwitch } from "@/components/plan/billing-switch";
import { PlanPrice } from "@/components/plan/plan-price";
import type { PlanCard } from "@/components/landing/sections";
import type { Billing } from "@/lib/plans";
import { cn } from "@/lib/utils";

/**
 * Tarjetas de precios de la landing con el selector Mensual / Anual (arranca en Mensual).
 * Con Anual, "Elegir …" lleva al registro con ?pago=anual: sigue hasta "Elegí tu plan".
 */
export function PricingCards({ plans }: { plans: PlanCard[] }) {
  const [billing, setBilling] = useState<Billing>("mensual");

  return (
    <>
      <BillingSwitch value={billing} onChange={setBilling} className="mt-8" />
      <div className="mt-6 grid gap-5 lg:grid-cols-3 lg:items-stretch">
        {plans.map((p) => {
          const href = p.plan && billing === "anual" ? `${p.cta.href}&pago=anual` : p.cta.href;
          return (
            <div
              key={p.name}
              className={cn(
                "relative flex flex-col rounded-2xl bg-card p-6 ring-1 sm:p-7",
                p.highlight ? "shadow-[0_24px_60px_-28px_var(--shadow-strong)] ring-2 ring-primary" : "ring-border",
              )}
            >
              {p.highlight && (
                <span className="absolute -top-3 left-6 rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
                  El más elegido
                </span>
              )}
              <h3 className="text-lg font-semibold">{p.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{p.pitch}</p>
              {p.plan ? (
                <PlanPrice plan={p.plan} billing={billing} />
              ) : (
                <div className="mt-5">
                  <p className="text-3xl font-semibold tracking-tight">{p.price}</p>
                  <p className="mt-1 min-h-10 text-sm text-muted-foreground">Según tus sucursales y tu equipo</p>
                </div>
              )}
              <ul className="mt-6 flex flex-1 flex-col gap-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                render={
                  p.cta.external ? (
                    <a href={href} target="_blank" rel="noopener noreferrer" />
                  ) : (
                    <Link href={href} />
                  )
                }
                nativeButton={false}
                size="lg"
                variant={p.highlight ? "default" : "outline"}
                className="mt-7 h-11 w-full"
              >
                {p.cta.external && <MessageCircle />} {p.cta.label}
              </Button>
            </div>
          );
        })}
      </div>
    </>
  );
}
