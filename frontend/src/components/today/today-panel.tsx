"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { CalendarCheck2, Check, CheckCheck, Coffee, Loader2, MoonStar, Play, Plus } from "lucide-react";
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { FinishPanel } from "@/components/appointments/finish-panel";
import { usePlanFeatures } from "@/components/appointments/message-templates";
import type { PaymentMethod } from "@/lib/clients/schemas";
import {
  isWaitingStatus,
  START_EARLY_MINUTES,
  STATUS_LABELS,
  STATUS_STYLES,
  type TodayAppointment,
} from "@/lib/appointments/status";

/**
 * Tarjeta "Hoy" del inicio: lo que estás atendiendo, lo que viene y lo que ya pasó.
 * También se usa como muestra en las pantallas de marca (login) con `demo`.
 */

type HoursInfo = {
  /** ¿Cargó su horario semanal? */
  hasHours: boolean;
  /** Horario real de hoy (ya descontados los bloqueos). */
  open: { start: string; end: string }[];
  /** Motivo si hoy está bloqueado todo el día. */
  allDayBlock?: string | null;
};

type TodayPanelProps = {
  appointments: TodayAppointment[];
  /** "vie 20 nov" */
  dateLabel: string;
  timeZone: string;
  hours: HoursInfo;
  /**
   * Muestra con hora fija (minutos desde medianoche) y sin acciones reales.
   * `tab`: pestaña elegida desde afuera (la muestra animada de la landing); `onTabChange`: la persona tocó una.
   */
  demo?: { nowMinutes: number; tab?: TabKey; onTabChange?: (tab: TabKey) => void };
  /** Tocar un turno (abre su detalle). */
  onOpen?: (id: string) => void;
  /** Iniciar / No vino. Devuelve un error si no se pudo. */
  onAction?: (id: string, status: "in_progress" | "no_show") => Promise<string | null>;
  /** Finalizar cita con el cobro (method null = sin cobrar). Devuelve un error si no se pudo. */
  onFinish?: (id: string, method: PaymentMethod | null, amount: number | null, visitNote?: string) => Promise<string | null>;
  /** "Anotar qué se hizo" al finalizar (Profesional). */
  visitNotes?: boolean;
  /** "Cargar turno" (cuando no hay turnos por venir). */
  onCreate?: () => void;
  className?: string;
};

export type TabKey = "now" | "upcoming" | "done";

function toMinutes(hhmm: string) {
  return Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
}

function nowInZone(timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone })
    .formatToParts(new Date());
  return Number(parts.find((p) => p.type === "hour")?.value) * 60 + Number(parts.find((p) => p.type === "minute")?.value);
}

function subscribeMinute(callback: () => void) {
  const id = setInterval(callback, 60_000);
  return () => clearInterval(id);
}

/** 25 → "25 min" · 90 → "1 h 30 min" (corto, debajo de la hora: "1 h 30") */
function inMinutes(m: number, short = false) {
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)} h ${m % 60}${short ? "" : " min"}` : `${Math.floor(m / 60)} h`;
}

export function TodayPanel({
  appointments,
  dateLabel,
  timeZone,
  hours,
  demo,
  onOpen,
  onAction,
  onFinish,
  visitNotes,
  onCreate,
  className,
}: TodayPanelProps) {
  // En el servidor (prerender) no hay "ahora": -1 = todavía no se sabe.
  const liveNow = useSyncExternalStore(subscribeMinute, () => nowInZone(timeZone), () => -1);
  const now = demo ? demo.nowMinutes : liveNow;

  const sorted = [...appointments].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
  const waiting = sorted.filter((a) => isWaitingStatus(a.status) && !a.rescheduledTo);
  // "En curso": los que se iniciaron con el botón. (En la muestra del login, por la hora.)
  const inProgress = demo
    ? waiting.filter((a) => toMinutes(a.start) <= now && now < toMinutes(a.end))
    : sorted.filter((a) => a.status === "in_progress" && !a.rescheduledTo);
  // Próximos: por venir y todavía no terminó su horario (incluye "ya es la hora" sin iniciar).
  const upcoming = waiting.filter((a) => !inProgress.includes(a) && (now < 0 || toMinutes(a.end) > now));
  const past = sorted.filter((a) => !inProgress.includes(a) && !upcoming.includes(a)).reverse();
  // Ya pasó la hora pero nadie marcó si vino: van primero en "Atendidos".
  const unclosed = demo ? [] : past.filter((a) => isWaitingStatus(a.status) && !a.rescheduledTo);
  const done = [...unclosed, ...past.filter((a) => !unclosed.includes(a))];
  // Turno con el recuadro "¿Cómo te pagó?" abierto.
  const [finishing, setFinishing] = useState<string | null>(null);
  // Básico (sin cobros): "Finalizar" termina el turno directo, sin preguntar cómo pagó.
  const { payments } = usePlanFeatures();
  const startFinish = async (id: string) => {
    if (payments) return (setFinishing(id), null);
    return onFinish ? onFinish(id, null, null) : null;
  };
  const finishPanel = (a: TodayAppointment) =>
    finishing === a.id && onFinish ? (
      <FinishPanel
        price={a.price ?? 0}
        allowSkip
        withNote={visitNotes}
        onCancel={() => setFinishing(null)}
        onSubmit={async (method, amount, note) => {
          const err = await onFinish(a.id, method, amount, note);
          if (!err) setFinishing(null);
          return err;
        }}
      />
    ) : null;

  // Pestaña automática: "En curso" si hay alguien, si no "Próximos". El usuario puede cambiarla.
  const [chosen, setChosen] = useState<TabKey | null>(null);
  const tab: TabKey = demo?.tab ?? chosen ?? (inProgress.length ? "now" : "upcoming");

  const nextUp = upcoming[0];
  const openNow = hours.open.some((r) => now >= 0 && toMinutes(r.start) <= now && now < toMinutes(r.end));


  return (
    <section
      className={cn("@container flex flex-col overflow-hidden rounded-xl bg-card shadow-[var(--card-shadow)] ring-1 ring-border", className)}
    >
      {/* Encabezado: fecha + horario de hoy */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 pt-4 @2xl:px-6 @2xl:pt-5">
        <h2 className="text-lg font-semibold tracking-tight">
          Hoy <span className="font-normal text-muted-foreground first-letter:uppercase">· {dateLabel}</span>
        </h2>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted-foreground">
          {hours.hasHours && now >= 0 && !hours.allDayBlock && (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold",
                openNow ? "bg-success-soft text-success" : "bg-raised text-secondary-foreground",
              )}
            >
              <span className={cn("size-1.5 rounded-full", openNow ? "bg-success" : "bg-muted-foreground")} />
              {openNow ? "Abierto ahora" : "Cerrado ahora"}
            </span>
          )}
          {!hours.hasHours ? (
            demo ? null : (
              <Link href="/dashboard/horarios" className="text-primary hover:underline">
                Cargá tus horarios para empezar →
              </Link>
            )
          ) : hours.allDayBlock ? (
            <span className="text-warning">No atendés hoy · {hours.allDayBlock}</span>
          ) : hours.open.length ? (
            <span>
              Atendés{" "}
              {hours.open.map((r, i) => (
                <span key={r.start} className="whitespace-nowrap text-foreground tabular-nums">
                  {i > 0 && " · "}
                  {r.start}–{r.end}
                </span>
              ))}
            </span>
          ) : (
            <span>Hoy está cerrado</span>
          )}
        </div>
      </div>

      <Tabs value={tab} onValueChange={(v) => (setChosen(v as TabKey), demo?.onTabChange?.(v as TabKey))} className="mt-3 gap-0">
        {/* Pestañas livianas: texto con una línea debajo de la elegida (se desliza al cambiar). */}
        {/* En la compu la línea de abajo la pone la franja de títulos de la tabla. */}
        <TabsPrimitive.List className="relative flex justify-center gap-8 border-b px-4 @2xl:border-b-0 @2xl:px-6">
          <TabsPrimitive.Indicator
            renderBeforeHydration
            className="absolute bottom-[-1px] left-0 h-0.5 w-(--active-tab-width) translate-x-(--active-tab-left) rounded-full bg-primary transition-[translate,width] duration-200 ease-out motion-reduce:transition-none"
          />
          <PanelTab value="now" label="En curso" count={inProgress.length} live={inProgress.length > 0} />
          <PanelTab value="upcoming" label="Próximos" count={upcoming.length} />
          <PanelTab
            value="done"
            label="Atendidos"
            count={done.length}
            warn={unclosed.length > 0}
            title={unclosed.length ? `${unclosed.length} sin cerrar: marcá si vinieron` : undefined}
          />
        </TabsPrimitive.List>

        <TabsContent value="now" className="animate-in duration-200 fade-in-0 motion-reduce:animate-none">
          {inProgress.length ? (
            <List>
              {inProgress.map((a) => {
                const totalMin = toMinutes(a.end) - toMinutes(a.start);
                const elapsed = Math.min(totalMin, Math.max(0, now - toMinutes(a.start)));
                const over = now >= toMinutes(a.end);
                return (
                  <Row
                    key={a.id}
                    appointment={a}
                    tone="live"
                    onOpen={onOpen}
                    status={<Chip style="in_progress">En curso</Chip>}
                    extra={
                      <div className="flex flex-col gap-1">
                        <div className="h-1 overflow-hidden rounded-full bg-primary/15">
                          <div
                            className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out motion-reduce:transition-none"
                            style={{ width: `${(elapsed / totalMin) * 100}%` }}
                          />
                        </div>
                        <p className={cn("text-xs", over ? "font-medium text-warning" : "text-muted-foreground")}>
                          {now < toMinutes(a.start)
                            ? `Termina a las ${a.end}`
                            : over
                              ? `Se pasó de su horario (terminaba a las ${a.end})`
                              : `Termina en ${inMinutes(totalMin - elapsed)}`}
                        </p>
                      </div>
                    }
                    actions={
                      finishing === a.id ? null : (
                        <QuickActions
                          demo={!!demo}
                          actions={[{ label: "Finalizar cita", icon: CheckCheck, primary: true, run: () => startFinish(a.id) }]}
                        />
                      )
                    }
                    below={finishPanel(a)}
                  />
                );
              })}
            </List>
          ) : (
            <EmptyState
              icon={nextUp ? Coffee : openNow ? Coffee : MoonStar}
              title={
                nextUp
                  ? `Libre hasta las ${nextUp.start}`
                  : openNow
                    ? "Ahora estás libre"
                    : hours.hasHours
                      ? "Fuera de tu horario"
                      : "Sin turnos en curso"
              }
              detail={
                nextUp
                  ? `Sigue ${nextUp.clientName} · ${nextUp.serviceName}`
                  : "Cuando inicies un turno, lo vas a ver acá con el tiempo que le queda."
              }
            />
          )}
        </TabsContent>

        <TabsContent value="upcoming" className="animate-in duration-200 fade-in-0 motion-reduce:animate-none">
          {upcoming.length ? (
            <List>
              {upcoming.map((a) => {
                const startsIn = now >= 0 ? toMinutes(a.start) - now : Infinity;
                const canStart = !demo && !!onAction && startsIn <= START_EARLY_MINUTES;
                return (
                  <Row
                    key={a.id}
                    appointment={a}
                    onOpen={onOpen}
                    status={<Chip style={a.status}>{STATUS_LABELS[a.status]}</Chip>}
                    soon={startsIn <= 60}
                    hint={
                      now < 0
                        ? undefined
                        : startsIn > 0
                          ? `en ${inMinutes(startsIn, true)}`
                          : startsIn === 0
                            ? "es ahora"
                            : `empezaba hace ${inMinutes(-startsIn)}`
                    }
                    actions={
                      canStart && finishing !== a.id ? (
                        <QuickActions
                          actions={[
                            { label: "Iniciar cita", icon: Play, primary: true, run: () => onAction!(a.id, "in_progress") },
                            ...(startsIn <= 0
                              ? [
                                  { label: "Finalizar", run: () => startFinish(a.id) },
                                  { label: "No vino", run: () => onAction!(a.id, "no_show") },
                                ]
                              : []),
                          ]}
                        />
                      ) : null
                    }
                    below={canStart ? finishPanel(a) : null}
                  />
                );
              })}
            </List>
          ) : (
            <EmptyState
              icon={CalendarCheck2}
              title="No tenés más turnos hoy"
              detail={demo ? "" : "Cuando cargues un turno o tus clientes reserven, aparecen acá."}
              action={!demo && onCreate ? { label: "Cargar turno", run: onCreate } : undefined}
            />
          )}
        </TabsContent>

        <TabsContent value="done" className="animate-in duration-200 fade-in-0 motion-reduce:animate-none">
          {done.length ? (
            <List>
              {done.map((a) => {
                const isUnclosed = unclosed.includes(a);
                return (
                  <Row
                    key={a.id}
                    appointment={a}
                    tone={isUnclosed ? "warn" : "past"}
                    onOpen={onOpen}
                    status={
                      a.rescheduledTo ? (
                        <Chip style="rescheduled">Reprogramado → {a.rescheduledTo}</Chip>
                      ) : isUnclosed ? (
                        <span className="inline-flex rounded-full bg-card px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-warning ring-1 ring-warning/30">
                          ¿Vino?
                        </span>
                      ) : (
                        <Chip style={a.status}>{STATUS_LABELS[a.status]}</Chip>
                      )
                    }
                    actions={
                      isUnclosed && onAction && finishing !== a.id ? (
                        <QuickActions
                          actions={[
                            { label: "Vino", icon: Check, primary: true, run: () => startFinish(a.id) },
                            { label: "No vino", run: () => onAction(a.id, "no_show") },
                          ]}
                        />
                      ) : null
                    }
                    below={isUnclosed ? finishPanel(a) : null}
                  />
                );
              })}
            </List>
          ) : (
            <EmptyState
              icon={CheckCheck}
              title="Todavía no atendiste a nadie hoy"
              detail="Acá vas a ver los turnos que pasaron: finalizados, cancelados, no vino o reprogramados."
            />
          )}
        </TabsContent>
      </Tabs>
    </section>
  );
}

function PanelTab({
  value,
  label,
  count,
  warn,
  live,
  title,
}: {
  value: TabKey;
  label: string;
  count: number;
  warn?: boolean;
  /** Hay alguien en curso: punto azul que late. */
  live?: boolean;
  title?: string;
}) {
  return (
    <TabsPrimitive.Tab
      value={value}
      title={title}
      className={cn(
        "group/tab relative flex h-11 items-center gap-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none transition-colors",
        "hover:text-foreground data-active:text-foreground",
        "focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-primary/30",
      )}
    >
      {live && (
        <span className="relative flex size-1.5" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
        </span>
      )}
      {label}
      <span
        className={cn(
          "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] leading-none font-semibold tabular-nums transition-colors",
          warn
            ? "bg-warning-soft text-warning"
            : "bg-raised text-muted-foreground group-data-active/tab:bg-primary-soft group-data-active/tab:text-primary",
        )}
      >
        {count}
      </span>
    </TabsPrimitive.Tab>
  );
}

/**
 * Columnas de la lista cuando la tarjeta es ancha (compu): Hora · Cliente · Servicio · Estado · Acciones.
 * Angosta (celular, muestras): Hora · Cliente (con el servicio abajo) · Estado, y las acciones debajo.
 */
const COLS =
  "grid grid-cols-[4.25rem_minmax(0,1fr)_auto] @2xl:grid-cols-[5.5rem_minmax(0,1.3fr)_minmax(0,1fr)_8.5rem_15rem]";

function List({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <div
        aria-hidden="true"
        className={cn(
          COLS,
          "mt-3 hidden gap-x-4 border-y bg-inset/60 px-6 py-2.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase @2xl:grid",
        )}
      >
        <span>Hora</span>
        <span>Cliente</span>
        <span>Servicio</span>
        <span>Estado</span>
        <span />
      </div>
      <ul className="divide-y">{children}</ul>
    </div>
  );
}

function Row({
  appointment: a,
  status,
  hint,
  soon,
  tone,
  extra,
  actions,
  below,
  onOpen,
}: {
  appointment: TodayAppointment;
  status: React.ReactNode;
  /** "en 32 min" (debajo de la hora). Sin hint, se muestra la hora de fin. */
  hint?: string;
  /** Empieza pronto: el hint va en azul. */
  soon?: boolean;
  /** live: en curso · warn: falta marcar si vino · past: ya pasó (más apagado). */
  tone?: "live" | "warn" | "past";
  /** Debajo del servicio (en curso: barra de progreso). */
  extra?: React.ReactNode;
  actions?: React.ReactNode;
  /** Ocupa todo el ancho debajo de la fila (recuadro de cobro). */
  below?: React.ReactNode;
  onOpen?: (id: string) => void;
}) {
  const past = tone === "past";
  const cells = (
    <>
      <div>
        <p className={cn("text-[15px] leading-tight font-semibold tabular-nums", past && "text-muted-foreground")}>{a.start}</p>
        <p
          className={cn(
            "mt-0.5 text-xs leading-tight whitespace-nowrap",
            hint && soon ? "font-semibold text-primary" : "text-muted-foreground",
          )}
        >
          {hint ?? <span className="tabular-nums">hasta {a.end}</span>}
        </p>
      </div>
      <div className="min-w-0">
        <p className={cn("truncate font-semibold", past && "font-medium text-secondary-foreground")}>{a.clientName}</p>
        <p className="truncate text-sm text-muted-foreground @2xl:hidden">{a.serviceName}</p>
      </div>
      <div className="hidden min-w-0 @2xl:block">
        <p className="truncate text-sm text-secondary-foreground">{a.serviceName}</p>
        {extra && <div className="mt-1.5 max-w-56">{extra}</div>}
      </div>
      <div className="justify-self-end @2xl:justify-self-start">{status}</div>
    </>
  );

  return (
    <li
      className={cn(
        COLS,
        "items-center gap-x-3 gap-y-3 px-4 py-3 @2xl:gap-x-4 @2xl:px-6",
        tone === "live" && "bg-primary-soft/50",
        tone === "warn" && "bg-warning-soft/60",
      )}
    >
      {onOpen ? (
        <button
          type="button"
          onClick={() => onOpen(a.id)}
          className="col-span-3 -mx-2 grid grid-cols-subgrid items-center gap-x-3 rounded-lg px-2 py-1 text-left transition-colors hover:bg-inset focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none @2xl:col-span-4 @2xl:gap-x-4"
        >
          {cells}
        </button>
      ) : (
        <div className="col-span-3 grid grid-cols-subgrid items-center gap-x-3 py-1 @2xl:col-span-4 @2xl:gap-x-4">{cells}</div>
      )}
      {extra && <div className="col-span-full @2xl:hidden">{extra}</div>}
      {actions ? (
        <div className="col-span-full @2xl:col-span-1 @2xl:justify-self-end">{actions}</div>
      ) : (
        <div className="hidden @2xl:block" aria-hidden="true" />
      )}
      {below && <div className="col-span-full">{below}</div>}
    </li>
  );
}

function Chip({ style, children }: { style: keyof typeof STATUS_STYLES; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap", STATUS_STYLES[style])}>
      {children}
    </span>
  );
}

type QuickAction = {
  label: string;
  icon?: React.ElementType;
  primary?: boolean;
  /** Devuelve un error para mostrar, o null. */
  run: () => Promise<string | null>;
};

/** Botones rápidos de una fila (Iniciar, Finalizar, Vino, No vino). En la muestra del login son solo visuales. */
function QuickActions({ actions, demo }: { actions: QuickAction[]; demo?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Botones de 44 px en el celular (fáciles de tocar entre un cliente y otro); ocupan todo el ancho.
  const base =
    "inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-semibold @2xl:h-9 @2xl:flex-none @2xl:px-3.5";
  const primary = cn(base, "bg-primary text-primary-foreground");
  const secondary = cn(base, "border border-line-strong bg-card text-foreground");

  if (demo) {
    return (
      <div className="flex gap-2" aria-hidden="true">
        {actions.map((x) => (
          <span key={x.label} className={x.primary ? primary : secondary}>
            {x.icon && <x.icon className="size-4" />} {x.label}
          </span>
        ))}
      </div>
    );
  }

  const act = (x: QuickAction) =>
    startTransition(async () => {
      setBusy(x.label);
      setError(null);
      const err = await x.run();
      if (err) setError(err);
      setBusy(null);
    });

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2 @2xl:flex-nowrap @2xl:justify-end">
        {actions.map((x) => (
          <button
            key={x.label}
            type="button"
            disabled={pending}
            onClick={() => act(x)}
            className={cn(
              x.primary ? primary : secondary,
              x.primary ? "transition-opacity hover:opacity-90" : "transition-colors hover:bg-raised",
              "disabled:opacity-60",
            )}
          >
            {busy === x.label ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              x.icon && <x.icon className="size-4" />
            )}
            {x.label}
          </button>
        ))}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  detail,
  action,
}: {
  icon: React.ElementType;
  title: string;
  detail: string;
  action?: { label: string; run: () => void };
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
      <span className="mb-1 flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon className="size-5" />
      </span>
      <p className="text-[15px] font-semibold">{title}</p>
      {detail && <p className="max-w-sm text-sm text-muted-foreground">{detail}</p>}
      {action && (
        <button
          type="button"
          onClick={action.run}
          className="mt-2 inline-flex h-10 items-center gap-1.5 rounded-lg border border-primary/30 bg-primary-soft px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary/15"
        >
          <Plus className="size-4" /> {action.label}
        </button>
      )}
    </div>
  );
}
