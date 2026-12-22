"use client";

import Link from "next/link";
import { ANNUAL_FREE_MONTHS, type Billing } from "@/lib/plans";
import { cn } from "@/lib/utils";

const OPTIONS: { key: Billing; label: string }[] = [
  { key: "mensual", label: "Mensual" },
  { key: "anual", label: "Anual" },
];

/**
 * Mensual · Anual (2 meses gratis): control segmentado (bandeja bg-inset, elegida bg-segment).
 * Con hrefs cambia la URL (/plan, sin JavaScript de por medio); con onChange, el estado de quien lo usa (landing).
 */
export function BillingSwitch({
  value,
  hrefs,
  onChange,
  className,
}: {
  value: Billing;
  hrefs?: Record<Billing, string>;
  onChange?: (billing: Billing) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label="Cómo pagar" className={cn("inline-flex gap-1 rounded-lg bg-inset p-1", className)}>
      {OPTIONS.map(({ key, label }) => {
        const selected = value === key;
        const content = (
          <>
            {label}
            {key === "anual" && (
              <span className="rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
                {ANNUAL_FREE_MONTHS} meses gratis
              </span>
            )}
          </>
        );
        const classes = cn(
          "flex h-9 items-center gap-2 rounded-md px-4 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
          selected
            ? "bg-segment font-medium text-foreground shadow-[var(--segment-shadow)]"
            : "text-muted-foreground hover:text-foreground",
        );
        return hrefs ? (
          <Link
            key={key}
            href={hrefs[key]}
            scroll={false}
            replace
            aria-current={selected ? "true" : undefined}
            className={classes}
          >
            {content}
          </Link>
        ) : (
          <button key={key} type="button" aria-pressed={selected} onClick={() => onChange?.(key)} className={classes}>
            {content}
          </button>
        );
      })}
    </div>
  );
}
