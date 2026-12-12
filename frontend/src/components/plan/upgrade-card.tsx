import { Check, MessageCircle, Sparkles } from "lucide-react";
import { PRO_HIGHLIGHTS, upgradeLink } from "@/lib/plans";

/** Lo que el Básico no incluye: qué trae Profesional y cómo pasarse (por WhatsApp a TurnoPy). */
export function UpgradeCard({ title, detail, businessName }: { title: string; detail: string; businessName: string }) {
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
        <a
          href={upgradeLink(businessName)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <MessageCircle className="size-4" /> Pasar a Profesional
        </a>
        <span className="text-sm text-muted-foreground">Gs. 159.000 por mes. Te lo activamos por WhatsApp.</span>
      </div>
    </section>
  );
}
