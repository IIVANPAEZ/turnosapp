"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, BellRing, CalendarClock, CalendarX, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ClientActivity as Item } from "@/lib/agenda/data";
import { markClientActivitySeen } from "@/lib/agenda/actions";
import { shortDayLabel } from "@/lib/time/zone";
import { agendaHref } from "./agenda/agenda-toolbar";

const ACTIONS = {
  confirmed: { verb: "confirmó que va", icon: Check, tone: "bg-success-soft text-success" },
  cancelled: { verb: "canceló su turno", icon: CalendarX, tone: "bg-destructive/10 text-destructive" },
  rescheduled: { verb: "cambió el horario", icon: CalendarClock, tone: "bg-primary-soft text-primary" },
} as const;

/**
 * Inicio → lo que hicieron tus clientes desde su link "Mi turno" (confirmar,
 * cancelar, cambiar horario). Desaparece cuando se marca como visto.
 */
export function ClientActivity({ items, today }: { items: Item[]; today: string }) {
  // Los que se marcan como vistos se ocultan al instante (y vuelven si falla).
  const [visible, hide] = useOptimistic(items, (list, ids: string[]) => list.filter((i) => !ids.includes(i.id)));
  const [pendingAll, startAll] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!visible.length) return null;

  const markSeen = (ids: string[], start: (cb: () => Promise<void>) => void) => {
    setError(null);
    start(async () => {
      hide(ids);
      const result = await markClientActivitySeen(ids);
      if (!result.ok) setError(result.error);
    });
  };

  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <header className="flex items-center gap-3 border-b px-4 py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <BellRing className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-medium">
            {visible.length === 1 ? "Un cliente hizo un cambio" : `Tus clientes hicieron ${visible.length} cambios`}
          </h3>
          <p className="text-xs text-muted-foreground">Desde el link “Mi turno” de tus mensajes.</p>
        </div>
        {visible.length > 1 && (
          <button
            type="button"
            onClick={() => markSeen(visible.map((i) => i.id), startAll)}
            disabled={pendingAll}
            className="shrink-0 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Marcar todo como visto
          </button>
        )}
      </header>

      {error && <p className="border-b px-4 py-2 text-xs text-destructive">{error}</p>}

      <ul className="divide-y">
        {visible.map((item) => (
          <Row key={item.id} item={item} today={today} onSeen={(start) => markSeen([item.id], start)} />
        ))}
      </ul>
    </section>
  );
}

function Row({
  item,
  today,
  onSeen,
}: {
  item: Item;
  today: string;
  onSeen: (start: (cb: () => Promise<void>) => void) => void;
}) {
  const [pending, startTransition] = useTransition();
  const a = ACTIONS[item.action];
  const Icon = a.icon;
  const day = (d: string) => (d === today ? "Hoy" : shortDayLabel(d));
  const target = item.action === "rescheduled" && item.newDate ? item.newDate : item.date;

  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full", a.tone)}>
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <span className="font-medium">{item.clientName}</span> {a.verb}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {item.serviceName} ·{" "}
          {item.action === "rescheduled" && item.newDate ? (
            <>
              <span className="line-through decoration-faint">
                {day(item.date)} <span className="font-mono tabular">{item.start}</span>
              </span>{" "}
              →{" "}
              <span className="text-foreground">
                {day(item.newDate)} <span className="font-mono tabular">{item.newStart}</span>
              </span>
            </>
          ) : (
            <>
              {day(item.date)} <span className="font-mono tabular">{item.start}</span>
            </>
          )}
          {item.memberName && ` · ${item.memberName}`}
        </p>
        {item.action === "cancelled" && item.cancelReason && (
          <p className="mt-0.5 text-xs text-muted-foreground">Motivo: “{item.cancelReason}”</p>
        )}
        <p className="mt-0.5 text-[11px] text-faint">{item.when}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Link
          href={agendaHref(target, "dia")}
          aria-label="Ver en la agenda"
          title="Ver en la agenda"
          className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-raised hover:text-foreground"
        >
          <ArrowRight className="size-4" />
        </Link>
        <button
          type="button"
          onClick={() => onSeen(startTransition)}
          disabled={pending}
          className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors hover:border-line-strong"
        >
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
          Listo
        </button>
      </div>
    </li>
  );
}
