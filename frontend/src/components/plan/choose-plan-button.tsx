"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { choosePlan } from "@/lib/business/actions";
import type { Billing, PaidPlan } from "@/lib/plans";

/** Botón de "Elegí tu plan": guarda la elección (plan pago pendiente o la prueba) y la acción redirige. */
export function ChoosePlanButton({
  plan,
  billing = "mensual",
  label,
  primary,
}: {
  /** null = seguir con la prueba gratis. */
  plan: PaidPlan | null;
  /** Pago mensual o anual del plan pago. */
  billing?: Billing;
  label: string;
  primary?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mt-7 flex flex-col gap-2">
      <Button
        type="button"
        size="lg"
        variant={primary ? "default" : "outline"}
        className="h-11 w-full"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const r = await choosePlan(plan, billing);
            if (r && !r.ok) setError(r.error);
          })
        }
      >
        {pending && <Loader2 className="animate-spin" />} {label}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
