"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarPlus, Check, Globe, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { formatPYG } from "@/lib/format";
import type { ClientAppointment, ClientDetail } from "@/lib/clients/actions";
import { MONTHS_LONG, WEEKDAYS_SHORT, weekdayOf } from "@/lib/time/zone";
import { NewAppointmentForm, type ServiceOption } from "../../agenda/new-appointment-form";
import { EditClient } from "../client-panel";
import {
  ClientNote,
  clientStats,
  ContactActions,
  PaymentLine,
  splitAppointments,
  StatusChip,
  UpcomingItem,
  VisitNote,
} from "../client-bits";
import { dayMonth, monthYear } from "../dates";

type ClientRecordProps = {
  detail: ClientDetail;
  today: string;
  services: ServiceOption[];
};

/** Ficha completa del cliente (Profesional): datos, nota, próximos e historial como línea de tiempo. */
export function ClientRecord({ detail, today, services }: ClientRecordProps) {
  const router = useRouter();
  const isMobile = useMediaQuery("(max-width: 639px)");
  const [sheet, setSheet] = useState<"edit" | "book" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const done = (message: string) => {
    setNotice(message);
    setSheet(null);
    router.refresh();
  };

  const { upcoming, history } = splitAppointments(detail, today);
  const stats = clientStats(detail);

  return (
    <>
      <Link
        href="/dashboard/clientes"
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Clientes
      </Link>

      {notice && (
        <p className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2 text-sm text-success" aria-live="polite">
          <Check className="size-4" /> {notice}
        </p>
      )}

      {/* Encabezado: quién es, cómo contactarlo y sus números en una franja */}
      <section className="overflow-hidden rounded-xl bg-card ring-1 ring-border">
        <div className="flex flex-col gap-4 px-5 py-5 md:flex-row md:items-start md:justify-between md:px-6">
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{detail.name}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">
              {detail.phone ?? "Sin celular"} · Cliente desde {monthYear(detail.since)}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <ContactActions detail={detail} onEdit={() => setSheet("edit")} />
            <Button size="sm" onClick={() => setSheet("book")} disabled={!services.length} className="h-10 sm:h-8">
              <CalendarPlus /> Nuevo turno
            </Button>
          </div>
        </div>
        {/* Para tener en cuenta: lo que vale siempre, a la vista antes que nada. */}
        <ClientNote key={detail.notes ?? ""} detail={detail} onSaved={done} className="border-t px-5 py-3.5 md:px-6" />
        <dl className="grid grid-cols-2 border-t bg-inset/50 sm:grid-cols-4 sm:divide-x">
          <Figure label="Visitas" value={String(stats.visits)} />
          <Figure label="No vino" value={String(stats.noShows)} tone={stats.noShows ? "warning" : undefined} />
          <Figure label={detail.ownOnly ? "Cobrado (tuyo)" : "Cobrado"} value={stats.paid ? formatPYG(stats.paid) : "—"} />
          <Figure label="Última visita" value={stats.lastVisit ? dayMonth(stats.lastVisit, today) : "—"} />
        </dl>
      </section>

      {/* Próximos turnos arriba, a todo el ancho; debajo, el historial. */}
      <section className="rounded-xl bg-card px-5 pt-4 pb-1.5 ring-1 ring-border md:px-6" aria-label="Próximos turnos">
        <h2 className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Próximos turnos</h2>
        {upcoming.length ? (
          <ul className="divide-y">
            {upcoming.map((a) => (
              <UpcomingItem key={a.id} a={a} today={today} />
            ))}
          </ul>
        ) : (
          <p className="pt-1.5 pb-3 text-sm text-muted-foreground">No tiene turnos por venir.</p>
        )}
      </section>

      <Timeline history={history} today={today} payments onSaved={done} />

      <Sheet open={sheet !== null} onOpenChange={(o) => !o && setSheet(null)}>
        <SheetContent
          side={isMobile ? "bottom" : "center"}
          className={cn("gap-0 p-0", isMobile ? "rounded-t-2xl data-[side=bottom]:h-[94dvh]" : "sm:max-w-lg")}
        >
          <SheetHeader className="px-5 pt-5 pb-4">
            <SheetTitle className="text-lg">{sheet === "book" ? "Nuevo turno" : "Editar cliente"}</SheetTitle>
            <SheetDescription>{sheet === "book" ? `Para ${detail.name}.` : detail.name}</SheetDescription>
          </SheetHeader>
          {sheet === "book" && (
            <NewAppointmentForm
              services={services}
              initialDate={today}
              initialClient={{ id: detail.id, name: detail.name, phone: detail.phone }}
              today={today}
              onCancel={() => setSheet(null)}
              onDone={(_id, message) => done(message)}
            />
          )}
          {sheet === "edit" && (
            <div className="overflow-y-auto px-5 pb-5">
              <EditClient detail={detail} backLabel="Cancelar" onCancel={() => setSheet(null)} onSaved={done} />
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

function Figure({ label, value, tone }: { label: string; value: string; tone?: "warning" }) {
  return (
    <div className="px-5 py-3 md:px-6">
      <dt className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className={cn("mt-0.5 truncate text-lg font-semibold tabular-nums", tone === "warning" && "text-warning")}>{value}</dd>
    </div>
  );
}

/** Punto de la línea de tiempo: el color dice cómo terminó el turno. */
const DOT: Record<string, string> = {
  completed: "bg-primary",
  no_show: "bg-warning",
  cancelled: "bg-destructive/60",
  rescheduled: "bg-now",
  pending: "bg-line-strong",
  confirmed: "bg-line-strong",
  in_progress: "bg-primary",
};

/** Historial agrupado por mes: el día grande a la izquierda, lo que se hizo a la derecha. */
function Timeline({
  history,
  today,
  payments,
  onSaved,
}: {
  history: ClientAppointment[];
  today: string;
  payments: boolean;
  onSaved: (message: string) => void;
}) {
  const months: { key: string; label: string; items: ClientAppointment[] }[] = [];
  for (const a of history) {
    const key = a.date.slice(0, 7);
    let m = months.at(-1);
    if (!m || m.key !== key) {
      const label = `${MONTHS_LONG[Number(key.slice(5, 7)) - 1]}${key.slice(0, 4) === today.slice(0, 4) ? "" : ` ${key.slice(0, 4)}`}`;
      m = { key, label, items: [] };
      months.push(m);
    }
    m.items.push(a);
  }

  return (
    <section className="rounded-xl bg-card ring-1 ring-border" aria-label="Historial">
      <div className="flex items-baseline justify-between gap-3 border-b px-5 py-4 md:px-6">
        <h2 className="text-base font-semibold">Historial</h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {history.length} turno{history.length === 1 ? "" : "s"}
        </span>
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
          <span className="flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary">
            <History className="size-5" />
          </span>
          <p className="text-sm font-medium">Todavía no tiene turnos pasados</p>
          <p className="max-w-xs text-sm text-muted-foreground">Cuando atiendas a este cliente, cada visita queda anotada acá.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6 px-5 py-5 md:px-6">
          {months.map((m) => (
            <div key={m.key}>
              <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{m.label}</h3>
              <ol>
                {m.items.map((a, i) => (
                  <li key={a.id} className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-3">
                    <div className="pt-2.5 text-center">
                      <p className="font-heading text-xl leading-none font-semibold tabular-nums">{Number(a.date.slice(8, 10))}</p>
                      <p className="mt-1 text-[11px] text-faint uppercase">{WEEKDAYS_SHORT[weekdayOf(a.date)]}</p>
                    </div>
                    <div className={cn("relative border-l pb-4 pl-5", i === m.items.length - 1 && "border-transparent pb-0")}>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute top-3.5 -left-[5px] size-2.5 rounded-full ring-4 ring-card",
                          DOT[a.rescheduled ? "rescheduled" : a.status],
                        )}
                      />
                      <div className="px-3 py-2">
                        <div className="flex items-start justify-between gap-3">
                          <p className="flex min-w-0 items-center gap-1.5 font-medium">
                            <span className="truncate">{a.serviceName}</span>
                            {a.online && <Globe className="size-3 shrink-0 text-primary" aria-label="Reservado online" />}
                          </p>
                          <StatusChip a={a} />
                        </div>
                        <p className="text-sm text-muted-foreground tabular-nums">
                          {a.start}–{a.end}
                          {a.memberName && ` · ${a.memberName}`}
                        </p>
                        <PaymentLine a={a} payments={payments} />
                        {a.notes && <p className="mt-0.5 text-xs wrap-anywhere text-muted-foreground italic">Al agendar: “{a.notes}”</p>}
                        <VisitNote a={a} onSaved={onSaved} />
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
