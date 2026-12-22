import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { formatGs, PLAN_PRICES, planPrice, PRO_HIGHLIGHTS, UPGRADE_HREF } from "@/lib/plans";

/** Lo que el Básico no incluye: qué trae Profesional y cómo pasarse (Elegí tu plan, con el Profesional marcado). */
export function UpgradeCard({ title, detail }: { title: string; detail: string }) {
  return (
    <section className="flex flex-col gap-5 rounded-xl bg-card p-6 shadow-[var(--card-shadow)] ring-1 ring-border sm:p-8">
      <div className="flex items-start gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Sparkles className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
          <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">{detail}</p>
        </div>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {PRO_HIGHLIGHTS.map((h) => (
          <li key={h} className="flex items-start gap-2 text-sm">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /> {h}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={UPGRADE_HREF}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Sparkles className="size-4" /> Pasar a Profesional
        </Link>
        <span className="text-sm text-muted-foreground">
          {PLAN_PRICES.profesional} por mes, o {formatGs(planPrice("profesional", "anual"))} por año con 2 meses gratis.
        </span>
      </div>
    </section>
  );
}
