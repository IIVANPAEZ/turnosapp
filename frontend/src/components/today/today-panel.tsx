"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, CalendarCheck2, Check, CheckCheck, Coffee, Loader2, MoonStar, Play, Plus } from "lucide-react";
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  /** Muestra con hora fija (minutos desde medianoche) y sin acciones reales. */
  demo?: { nowMinutes: number };
  /** Tocar un turno (abre su detalle). */
  onOpen?: (id: string) => void;
  /** Iniciar / No vino. Devuelve un error si no se pudo. */
  onAction?: (id: string, status: "in_progress" | "no_show") => Promise<string | null>;
  /** Finalizar cita con el cobro (method null = sin cobrar). Devuelve un error si no se pudo. */
  onFinish?: (id: string, method: PaymentMethod | null, amount: number | null) => Promise<string | null>;
  /** "Cargar turno" (cuando no hay turnos por venir). */
  onCreate?: () => void;
  className?: string;
};

type TabKey = "now" | "upcoming" | "done";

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
        onCancel={() => setFinishing(null)}
        onSubmit={async (method, amount) => {
          const err = await onFinish(a.id, method, amount);
          if (!err) setFinishing(null);
          return err;
        }}
      />
    ) : null;

  // Pestaña automática: "En curso" si hay alguien, si no "Próximos". El usuario puede cambiarla.
  const [chosen, setChosen] = useState<TabKey | null>(null);
  const tab: TabKey = chosen ?? (inProgress.length ? "now" : "upcoming");

  const nextUp = upcoming[0];
  const openNow = hours.open.some((r) => now >= 0 && toMinutes(r.start) <= now && now < toMinutes(r.end));


  return (
    <section className={cn("flex flex-col gap-4 rounded-xl bg-card p-4 shadow-[var(--card-shadow)] ring-1 ring-border sm:gap-5 sm:p-6", className)}>
      {/* Encabezado: fecha + horario de hoy */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-lg font-semibold tracking-tight sm:text-xl">
            <span>
              Hoy <span className="first-letter:uppercase">· {dateLabel}</span>
            </span>
            {hours.hasHours && now >= 0 && !hours.allDayBlock && (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-sans text-xs font-semibold tracking-normal",
                  openNow ? "bg-success-soft text-success" : "bg-raised text-secondary-foreground",
                )}
              >
                <span className={cn("size-1.5 rounded-full", openNow ? "bg-success" : "bg-muted-foreground")} />
                {openNow ? "Abierto ahora" : "Cerrado ahora"}
              </span>
            )}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {!hours.hasHours ? (
              demo ? null : (
                <Link href="/dashboard/horarios" className="text-primary hover:underline">
                  Cargá tus horarios para empezar →
                </Link>
              )
            ) : hours.allDayBlock ? (
              <span className="text-warning">No atendés hoy · {hours.allDayBlock}</span>
            ) : hours.open.length ? (
              <>
                Atendés{" "}
                {hours.open.map((r, i) => (
                  <span key={r.start} className="font-mono whitespace-nowrap text-foreground tabular">
                    {i > 0 && " · "}
                    {r.start}–{r.end}
                  </span>
                ))}
              </>
            ) : (
              "Hoy está cerrado"
            )}
          </p>
        </div>
        {!demo && (
          <Link
            href="/dashboard/agenda"
            className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft"
          >
            <span className="hidden sm:inline">Abrir agenda</span>
            <span className="sm:hidden">Agenda</span>
            <ArrowRight className="size-4" />
          </Link>
        )}
      </div>

      <Tabs value={tab} onValueChange={(v) => setChosen(v as TabKey)} className="gap-4">
        {/* Control segmentado: bandeja gris sutil; la opción elegida (blanca) se desliza entre pestañas. */}
        <TabsList className="relative grid h-10 w-full grid-cols-3 rounded-lg bg-inset p-1 ring-1 ring-border/50 ring-inset group-data-horizontal/tabs:h-10">
          <TabsPrimitive.Indicator
            renderBeforeHydration
            className="absolute top-(--active-tab-top) left-0 h-(--active-tab-height) w-(--active-tab-width) translate-x-(--active-tab-left) rounded-md bg-segment shadow-[var(--segment-shadow)] ring-1 ring-border/60 transition-[translate,width] duration-200 ease-out motion-reduce:transition-none"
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
        </TabsList>

        <TabsContent value="now" className="min-h-24 animate-in duration-200 fade-in-0 motion-reduce:animate-none">
          {inProgress.length ? (
            <ul className="flex flex-col gap-2">
              {inProgress.map((a) => {
                const totalMin = toMinutes(a.end) - toMinutes(a.start);
                const elapsed = Math.min(totalMin, Math.max(0, now - toMinutes(a.start)));
                return (
                  <li key={a.id} className="flex flex-col gap-3 rounded-xl border border-primary/25 bg-primary-soft/60 p-4">
                    <AppointmentRow appointment={a} chip={<Chip style="in_progress">En curso</Chip>} onOpen={onOpen} />
                    <div className="flex flex-col gap-1.5">
                      <div className="h-2 overflow-hidden rounded-full bg-primary/15">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${(elapsed / totalMin) * 100}%` }} />
                      </div>
                      <p className={cn("text-sm", now >= toMinutes(a.end) ? "text-warning" : "text-muted-foreground")}>
                        {now < toMinutes(a.start)
                          ? `Termina a las ${a.end}`
                          : now >= toMinutes(a.end)
                            ? `Se pasó de su horario (terminaba a las ${a.end})`
                            : `Termina en ${inMinutes(totalMin - elapsed)}`}
                      </p>
                    </div>
                    {finishing === a.id ? (
                      finishPanel(a)
                    ) : (
                      <QuickActions
                        demo={!!demo}
                        actions={[{ label: "Finalizar cita", icon: CheckCheck, primary: true, run: () => startFinish(a.id) }]}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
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

        <TabsContent value="upcoming" className="min-h-24 animate-in duration-200 fade-in-0 motion-reduce:animate-none">
          {upcoming.length ? (
            <ul className="flex flex-col divide-y">
              {upcoming.map((a) => {
                const startsIn = now >= 0 ? toMinutes(a.start) - now : Infinity;
                const canStart = !demo && !!onAction && startsIn <= START_EARLY_MINUTES;
                return (
                  // En la compu, los botones van a la derecha de la fila (aprovecha el ancho).
                  <li key={a.id} className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 md:flex-row md:items-center md:gap-6">
                    <AppointmentRow
                      appointment={a}
                      chip={<Chip style={a.status}>{STATUS_LABELS[a.status]}</Chip>}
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
                      onOpen={onOpen}
                    />
                    {canStart &&
                      (finishing === a.id ? (
                        finishPanel(a)
                      ) : (
                        <div className="shrink-0 sm:pl-[9.75rem] md:pl-0">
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
                        </div>
                      ))}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={CalendarCheck2}
              title="No tenés más turnos hoy"
              detail={demo ? "" : "Cuando cargues un turno o tus clientes reserven, aparecen acá."}
              action={!demo && onCreate ? { label: "Cargar turno", run: onCreate } : undefined}
            />
          )}
        </TabsContent>

        <TabsContent value="done" className="min-h-24 animate-in duration-200 fade-in-0 motion-reduce:animate-none">
          {done.length ? (
            <ul className="flex flex-col divide-y">
              {done.map((a) => {
                const isUnclosed = unclosed.includes(a);
                return (
                  <li
                    key={a.id}
                    className={cn(
                      "flex flex-col gap-3 md:flex-row md:items-center md:gap-6",
                      isUnclosed ? "mb-2 rounded-xl border border-warning/40 bg-warning-soft p-4" : "py-3",
                    )}
                  >
                    <AppointmentRow
                      appointment={a}
                      muted={!isUnclosed}
                      onOpen={onOpen}
                      chip={
                        a.rescheduledTo ? (
                          <Chip style="rescheduled">Reprogramado → {a.rescheduledTo}</Chip>
                        ) : isUnclosed ? (
                          <span className="inline-flex rounded-full bg-card px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-warning ring-1 ring-warning/30">
                            ¿Vino?
                          </span>
                        ) : (
                          <Chip style={a.status}>{STATUS_LABELS[a.status]}</Chip>
                        )
                      }
                    />
                    {isUnclosed && onAction &&
                      (finishing === a.id ? (
                        finishPanel(a)
                      ) : (
                        <div className="shrink-0 sm:pl-[9.75rem] md:pl-0">
                          <QuickActions
                            actions={[
                              { label: "Vino", icon: Check, primary: true, run: () => startFinish(a.id) },
                              { label: "No vino", run: () => onAction(a.id, "no_show") },
                            ]}
                          />
                        </div>
                      ))}
                  </li>
                );
              })}
            </ul>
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
    <TabsTrigger
      value={value}
      title={title}
      className={cn(
        // El fondo blanco lo pone el indicador que se desliza; acá solo texto y contador.
        "group/tab relative z-10 h-full gap-1.5 rounded-md border-0 px-2 text-sm font-medium text-muted-foreground transition-colors duration-200",
        "hover:text-foreground data-active:bg-transparent data-active:text-foreground",
        "group-data-[variant=default]/tabs-list:data-active:shadow-none",
        // Foco de teclado: aro fino y suave (sin el contorno grueso).
        "focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none",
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
          "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[11px] leading-none font-semibold tabular transition-colors duration-200",
          warn
            ? "bg-warning-soft text-warning"
            : "bg-raised text-muted-foreground group-data-active/tab:bg-primary-soft group-data-active/tab:text-primary",
        )}
      >
        {count}
      </span>
    </TabsTrigger>
  );
}

/** Color del borde de cada fila según el estado del turno. */
const STATUS_EDGE: Record<TodayAppointment["status"] | "rescheduled", string> = {
  pending: "bg-primary/35",
  confirmed: "bg-success",
  in_progress: "bg-primary",
  completed: "bg-line-strong",
  no_show: "bg-warning",
  cancelled: "bg-destructive/60",
  rescheduled: "bg-now",
};

/** "Carla Duarte" → "CD" */
function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

function AppointmentRow({
  appointment: a,
  chip,
  hint,
  soon,
  muted,
  onOpen,
}: {
  appointment: TodayAppointment;
  chip: React.ReactNode;
  /** "en 32 min" (debajo de la hora). Sin hint, se muestra la hora de fin. */
  hint?: string;
  /** Empieza pronto: el hint va en azul. */
  soon?: boolean;
  muted?: boolean;
  onOpen?: (id: string) => void;
}) {
  const content = (
    <>
      {/* Borde con el color del estado (como en la agenda). */}
      <span
        className={cn("w-1 shrink-0 self-stretch rounded-full", a.rescheduledTo ? STATUS_EDGE.rescheduled : STATUS_EDGE[a.status])}
        aria-hidden="true"
      />
      <div className="w-20 shrink-0">
        <p className={cn("font-mono text-lg leading-snug font-semibold tabular", muted ? "text-muted-foreground" : "text-foreground")}>
          {a.start}
        </p>
        {hint ? (
          <p className={cn("mt-0.5 text-[13px] leading-tight", soon ? "font-semibold text-primary" : "text-muted-foreground")}>{hint}</p>
        ) : (
          <p className="text-[13px] whitespace-nowrap text-muted-foreground">
            hasta <span className="font-mono tabular">{a.end}</span>
          </p>
        )}
      </div>
      <span
        className={cn(
          "hidden size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold sm:flex",
          muted ? "bg-raised text-muted-foreground" : "bg-primary-soft text-primary",
        )}
        aria-hidden="true"
      >
        {initials(a.clientName)}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-base font-semibold", muted && "font-medium text-secondary-foreground")}>{a.clientName}</p>
        <p className="truncate text-sm text-muted-foreground">{a.serviceName}</p>
      </div>
      <div className="shrink-0">{chip}</div>
    </>
  );
  if (!onOpen) return <div className="flex min-w-0 flex-1 items-start gap-3">{content}</div>;
  return (
    <button
      type="button"
      onClick={() => onOpen(a.id)}
      className="-mx-2 flex min-w-0 flex-1 items-start gap-3 rounded-lg px-2 py-1 text-left transition-colors hover:bg-inset"
    >
      {content}
    </button>
  );
}

function Chip({ style, children }: { style: keyof typeof STATUS_STYLES; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", STATUS_STYLES[style])}>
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
  const base = "inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-semibold sm:h-10 sm:flex-none";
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
      <div className="flex flex-wrap gap-2">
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
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line-strong px-6 py-9 text-center">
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
