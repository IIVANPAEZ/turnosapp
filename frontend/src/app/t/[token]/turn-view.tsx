"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { DirectionsLink } from "@/components/business/directions-link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  CalendarX,
  Check,
  ChevronRight,
  Clock,
  Info,
  Loader2,
  MapPin,
  MessageCircle,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDuration, formatPYG } from "@/lib/format";
import type { ClientTurn } from "@/lib/public/turn";
import { cancelTurn, confirmTurn, fetchRescheduleSlots, rescheduleTurn, type TurnActionResult } from "@/lib/public/turn-actions";
import { buildIcs, downloadIcs } from "@/lib/public/ics";
import { addDays, MONTHS_LONG, startOfWeek, WEEKDAYS_LONG, WEEKDAYS_SHORT, weekdayOf } from "@/lib/time/zone";
import { relativeDay, whatsAppLink } from "@/lib/whatsapp";
import { BarButton, BottomBar, DateBadge, WeekPicker } from "@/components/public/booking-parts";

type Mode = "view" | "reschedule" | "cancel";
type Done = "confirmed" | "cancelled" | "rescheduled" | null;

const longDay = (d: string) =>
  `${WEEKDAYS_LONG[weekdayOf(d)]} ${Number(d.slice(8, 10))} de ${MONTHS_LONG[Number(d.slice(5, 7)) - 1]}`;

type Tone = "ok" | "wait" | "off" | "bad";

const STATUS_LABEL: Record<ClientTurn["status"], { label: string; tone: Tone }> = {
  pending: { label: "Por confirmar", tone: "wait" },
  confirmed: { label: "Confirmado", tone: "ok" },
  in_progress: { label: "En curso", tone: "ok" },
  completed: { label: "Realizado", tone: "off" },
  cancelled: { label: "Cancelado", tone: "bad" },
  no_show: { label: "No asistió", tone: "off" },
};

export function TurnView({
  turn,
  today,
  maxDays,
  map,
}: {
  turn: ClientTurn;
  today: string;
  maxDays: number;
  /** Mapa del local (lo arma el servidor; null si el negocio no cargó su link de Maps). */
  map?: React.ReactNode;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("view");
  const [done, setDone] = useState<Done>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const b = turn.business;
  const active = turn.status === "pending" || turn.status === "confirmed";
  const past = turn.date < today || (!active && turn.status !== "cancelled");
  const contact = whatsAppLink(
    b.whatsapp,
    `Hola, soy ${turn.clientName}. Te escribo por mi turno de ${turn.serviceName} ${relativeDay(turn.date, today)} a las ${turn.start}.`,
  );

  const goTo = (next: Mode) => {
    setMode(next);
    setError(null);
    setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 50);
  };

  // Después de cada acción: datos frescos del servidor y un aviso arriba.
  const finish = (result: TurnActionResult, what: NonNullable<Done>) => {
    if (!result.ok) {
      setError(result.message);
      return false;
    }
    setDone(what);
    setMode("view");
    router.refresh();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return true;
  };

  const confirm = () => {
    setError(null);
    startTransition(async () => {
      finish(await confirmTurn(turn.token), "confirmed");
    });
  };

  const addToCalendar = () => {
    const ics = buildIcs({
      uid: turn.token,
      date: turn.date,
      time: turn.start,
      durationMinutes: turn.durationMinutes,
      timeZone: b.timezone,
      title: `${turn.serviceName} · ${b.name}`,
      location: b.place,
      description: turn.status === "confirmed" ? "Turno confirmado." : `Turno por confirmar con ${b.name}.`,
    });
    downloadIcs(`turno-${b.slug}-${turn.date}.ics`, ics);
  };

  if (mode === "reschedule") {
    return (
      <ReschedulePicker
        turn={turn}
        today={today}
        maxDays={maxDays}
        onBack={() => goTo("view")}
        onDone={(r) => finish(r, "rescheduled")}
      />
    );
  }

  if (mode === "cancel") {
    return (
      <CancelStep
        turn={turn}
        today={today}
        onBack={() => goTo("view")}
        onDone={(r) => finish(r, "cancelled")}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4" aria-live="polite">
      <StatusBanner turn={turn} done={done} today={today} past={past} />

      {!done && turn.wasRescheduled && active && (
        <Notice tone="info" icon={Info}>
          Este turno se cambió de horario. Estos son los datos actualizados.
        </Notice>
      )}

      <section className="overflow-hidden rounded-2xl bg-card ring-1 ring-border">
        <TurnSummary turn={turn} map={map} />

        {active && !past && (
          <div className="flex flex-col gap-3 border-t p-4 sm:p-5">
            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" /> {error}
              </p>
            )}
            {turn.canConfirm && (
              <button
                type="button"
                onClick={confirm}
                disabled={pending}
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-[color-mix(in_oklch,var(--primary),black_12%)] disabled:opacity-60"
              >
                {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-5" strokeWidth={2.5} />}
                {pending ? "Confirmando…" : "Confirmo que voy"}
              </button>
            )}

            {(turn.canReschedule || turn.canChange) && (
              <div className="grid grid-cols-2 gap-2">
                {turn.canReschedule && (
                  <SecondaryButton onClick={() => goTo("reschedule")} icon={CalendarClock}>
                    Cambiar horario
                  </SecondaryButton>
                )}
                {turn.canChange && (
                  <SecondaryButton
                    onClick={() => goTo("cancel")}
                    icon={CalendarX}
                    danger
                    className={!turn.canReschedule ? "col-span-2" : undefined}
                  >
                    Cancelar turno
                  </SecondaryButton>
                )}
              </div>
            )}

            <p className="flex items-start gap-2.5 rounded-xl bg-inset px-3.5 py-3 text-sm text-muted-foreground">
              <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                {turn.canChange ? (
                  <>
                    Podés {turn.canReschedule ? "cambiar o cancelar" : "cancelar"} desde acá hasta el{" "}
                    <strong className="font-semibold text-foreground">
                      {longDay(turn.changeUntil.date).toLowerCase()} a las{" "}
                      <span className="font-mono tabular">{turn.changeUntil.time}</span>
                    </strong>
                    .{!turn.canReschedule && " Por ahora el horario no se puede cambiar desde acá: escribile al negocio."}
                  </>
                ) : (
                  <>Ya pasó el plazo para cambiar o cancelar desde acá. Si necesitás algo, escribile al negocio.</>
                )}
              </span>
            </p>
          </div>
        )}
      </section>

      {turn.status === "cancelled" && b.bookingEnabled && (
        <a
          href={`/${b.slug}`}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-[color-mix(in_oklch,var(--primary),black_12%)]"
        >
          Reservar otro turno <ChevronRight className="size-4" />
        </a>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        {active && !past && (
          <SecondaryButton onClick={addToCalendar} icon={CalendarPlus} className={!contact ? "sm:col-span-2" : undefined}>
            Agregar a mi calendario
          </SecondaryButton>
        )}
        {contact && (
          <a
            href={contact}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "flex h-11 items-center justify-center gap-2 rounded-xl border border-success/30 bg-success-soft font-medium text-success transition-colors hover:bg-success/20",
              !(active && !past) && "sm:col-span-2",
            )}
          >
            <MessageCircle className="size-4" /> Escribir al negocio
          </a>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Estado, datos del turno y avisos
// ---------------------------------------------------------------------------

/** Lo primero que se lee: en qué está el turno y qué hacer. */
function StatusBanner({ turn, done, today, past }: { turn: ClientTurn; done: Done; today: string; past: boolean }) {
  // Recién hecha la acción, el estado se adelanta a los datos frescos del servidor.
  const s =
    done === "confirmed" ? STATUS_LABEL.confirmed : done === "cancelled" ? STATUS_LABEL.cancelled : STATUS_LABEL[turn.status];
  const b = turn.business;
  let text: string;
  if (done === "confirmed") text = `¡Gracias, ${turn.clientName}! Confirmaste tu turno. Te esperamos.`;
  else if (done === "rescheduled") text = `¡Listo, cambiaste el horario! Estos son los datos nuevos; ${b.name} ya está al tanto.`;
  else if (done === "cancelled") text = `Listo, cancelaste tu turno. ${b.name} ya está al tanto.`;
  else if (turn.status === "pending")
    text = turn.canConfirm && !past ? `Avisale a ${b.name} que vas: tocá “Confirmo que voy”.` : `${b.name} todavía no lo confirmó.`;
  else if (turn.status === "confirmed")
    text = turn.clientAction === "confirmed" ? `Ya confirmaste que vas. ${b.name} te espera.` : `${b.name} te espera ${relativeDay(turn.date, today)}.`;
  else if (turn.status === "cancelled") text = "Este turno ya no está activo.";
  else if (turn.status === "in_progress") text = "Tu turno está en curso.";
  else text = "Este turno ya pasó.";

  const Icon = s.tone === "bad" ? X : s.tone === "wait" ? Clock : s.tone === "ok" ? Check : Info;
  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-3 rounded-2xl px-4 py-3.5 ring-1",
        s.tone === "ok" && "bg-success-soft ring-success/25",
        s.tone === "wait" && "bg-primary-soft ring-primary/20",
        s.tone === "bad" && "bg-destructive/8 ring-destructive/25",
        s.tone === "off" && "bg-inset ring-border",
      )}
    >
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-full text-primary-foreground",
          s.tone === "ok" && "bg-success",
          s.tone === "wait" && "bg-primary",
          s.tone === "bad" && "bg-destructive",
          s.tone === "off" && "bg-muted-foreground",
        )}
        aria-hidden="true"
      >
        <Icon className="size-5" strokeWidth={2.5} />
      </span>
      <div className="min-w-0">
        <p
          className={cn(
            "font-heading text-base font-bold",
            s.tone === "ok" && "text-success",
            s.tone === "wait" && "text-primary",
            s.tone === "bad" && "text-destructive",
          )}
        >
          {s.label}
        </p>
        <p className="text-sm text-foreground/80">{text}</p>
      </div>
    </div>
  );
}

/** Fecha y hora bien grandes, separadas; abajo servicio, precio y lugar. */
function TurnSummary({ turn, map }: { turn: ClientTurn; map?: React.ReactNode }) {
  const off = turn.status === "cancelled" || turn.status === "completed" || turn.status === "no_show";
  return (
    <div className="flex flex-col gap-3 p-4 sm:p-5">
      <div>
        <p className={cn("text-[15px] font-semibold first-letter:uppercase", off && "text-muted-foreground")}>{longDay(turn.date)}</p>
        <p
          className={cn(
            "font-mono text-5xl leading-none font-semibold tracking-tight tabular",
            off ? "text-muted-foreground line-through decoration-2" : "text-foreground",
          )}
        >
          {turn.start}
        </p>
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3 text-sm">
        <p className="font-semibold">{turn.serviceName}</p>
        <p className="text-muted-foreground">
          {formatDuration(turn.durationMinutes)} (hasta las <span className="font-mono tabular">{turn.end}</span>) ·{" "}
          {turn.priceType === "from" && "desde "}
          <span className="tabular">{formatPYG(turn.price)}</span>
        </p>
        {/* En pantalla grande, el lugar va en la columna izquierda ("Dónde te atienden"). */}
        {turn.business.place && (
          <p className="flex items-center gap-1.5 text-muted-foreground lg:hidden">
            <MapPin className="size-4 shrink-0 text-faint" /> {turn.business.place}
          </p>
        )}
        {map && <div className="mt-1.5 lg:hidden">{map}</div>}
        <DirectionsLink href={turn.business.mapsUrl} className="mt-1 self-start lg:hidden" />
      </div>
    </div>
  );
}

function Notice({
  tone,
  icon: Icon,
  children,
}: {
  tone: "ok" | "info" | "warn";
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <p
      role="status"
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm",
        tone === "ok" && "border-success/30 bg-success-soft text-success",
        tone === "info" && "border-primary/20 bg-card text-foreground",
        tone === "warn" && "border-warning/30 bg-warning-soft text-warning",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
      <span>{children}</span>
    </p>
  );
}

function SecondaryButton({
  onClick,
  icon: Icon,
  danger,
  className,
  children,
}: {
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  danger?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-11 min-w-0 items-center justify-center gap-2 rounded-xl border border-line-strong bg-card px-2 text-sm font-semibold transition-colors hover:bg-inset",
        danger && "text-destructive hover:border-destructive/40 hover:bg-destructive/5",
        className,
      )}
    >
      <Icon className="size-4 shrink-0" /> <span className="truncate">{children}</span>
    </button>
  );
}

function BackLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-ml-2 flex w-fit items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft"
    >
      <ArrowLeft className="size-4" /> {children}
    </button>
  );
}

/** Un turno en una línea, para "Tu turno actual" / "Nuevo horario". */
function SlotRow({
  label,
  date,
  time,
  tone,
  placeholder,
}: {
  label: string;
  date: string | null;
  time: string | null;
  tone: "old" | "new";
  placeholder?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl px-3.5 py-3",
        tone === "old" ? "bg-inset" : date && time ? "bg-primary-soft ring-2 ring-primary" : "border-2 border-dashed border-line-strong",
      )}
    >
      {date && time ? (
        <DateBadge date={date} className={cn("w-12 py-1.5", tone === "old" && "bg-card text-muted-foreground")} />
      ) : (
        <span className="flex h-[4.25rem] w-12 shrink-0 items-center justify-center rounded-xl bg-inset text-faint">?</span>
      )}
      <div className="min-w-0">
        <p className={cn("text-xs font-semibold tracking-wide uppercase", tone === "old" ? "text-muted-foreground" : "text-primary")}>{label}</p>
        {date && time ? (
          <p className={cn("text-[15px] font-semibold", tone === "old" && "text-muted-foreground line-through decoration-faint")}>
            {longDay(date)} · <span className="font-mono tabular">{time}</span>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">{placeholder}</p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Cancelar
// ---------------------------------------------------------------------------

function CancelStep({
  turn,
  today,
  onBack,
  onDone,
}: {
  turn: ClientTurn;
  today: string;
  onBack: () => void;
  onDone: (result: TurnActionResult) => boolean;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = await cancelTurn(turn.token, reason);
      if (!onDone(result) && !result.ok) setError(result.message);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <BackLink onClick={onBack}>Volver a mi turno</BackLink>
      <section className="flex flex-col gap-4 rounded-2xl bg-card p-4 ring-1 ring-border sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <CalendarX className="size-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">
              ¿Cancelar tu turno {relativeDay(turn.date, today).replace(/^el /, "del ").replace(/^(hoy|mañana)$/, "de $1")}?
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              El horario queda libre para otra persona y {turn.business.name} recibe el aviso. Esto no se puede deshacer.
            </p>
          </div>
        </div>
        <SlotRow label={turn.serviceName} date={turn.date} time={turn.start} tone="new" />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="cancel-reason" className="text-sm font-medium">
            Motivo <span className="font-normal text-muted-foreground">(opcional, lo ve el negocio)</span>
          </label>
          <input
            id="cancel-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={120}
            placeholder="Ej.: me surgió un imprevisto"
            className="h-11 rounded-lg border border-input bg-card px-3 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>
        {error && (
          <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" /> {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onBack}
            className="h-11 rounded-xl border border-line-strong bg-card px-4 font-semibold transition-colors hover:bg-inset"
          >
            No, mantener mi turno
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={pending}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-destructive px-5 font-semibold text-white transition-opacity disabled:opacity-60"
          >
            {pending && <Loader2 className="size-4 animate-spin" />}
            {pending ? "Cancelando…" : "Sí, cancelar turno"}
          </button>
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Cambiar horario (mismo selector que la reserva online)
// ---------------------------------------------------------------------------

function ReschedulePicker({
  turn,
  today,
  maxDays,
  onBack,
  onDone,
}: {
  turn: ClientTurn;
  today: string;
  maxDays: number;
  onBack: () => void;
  onDone: (result: TurnActionResult) => boolean;
}) {
  const [slotsByDay, setSlotsByDay] = useState<Record<string, string[]>>({});
  const [loadedWeeks, setLoadedWeeks] = useState<Record<number, true>>({});
  const [chosenWeek, setChosenWeek] = useState<number | null>(null);
  const [loading, startLoading] = useTransition();
  const inFlight = useRef(new Set<number>());
  const generation = useRef(0);
  const [day, setDay] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const firstMonday = startOfWeek(today);
  const lastAllowed = addDays(today, maxDays);
  const maxWeek = Math.floor((Date.parse(lastAllowed) - Date.parse(firstMonday)) / (7 * 86_400_000));
  const weekDays = (w: number) => Array.from({ length: 7 }, (_, i) => addDays(firstMonday, w * 7 + i));
  const weekHasSlots = (w: number) => weekDays(w).some((d) => (slotsByDay[d]?.length ?? 0) > 0);

  // Semana automática: la primera con lugar (mientras se van cargando, la última cargada).
  let autoWeek = 0;
  let searching = false;
  for (let w = 0; w <= maxWeek; w++) {
    autoWeek = w;
    if (!loadedWeeks[w]) {
      searching = true;
      autoWeek = Math.max(0, w - 1);
      break;
    }
    if (weekHasSlots(w)) break;
  }
  const week = chosenWeek ?? autoWeek;
  const days = weekDays(week);

  function resetSlots() {
    setSlotsByDay({});
    setLoadedWeeks({});
    inFlight.current.clear();
    generation.current++;
  }

  useEffect(() => {
    const wanted = [week, week + 1];
    if (chosenWeek === null && searching) wanted.push(autoWeek + 1);
    const missing = wanted.filter((w) => w >= 0 && w <= maxWeek && !loadedWeeks[w] && !inFlight.current.has(w));
    if (!missing.length) return;
    const gen = generation.current;
    for (const w of missing) {
      inFlight.current.add(w);
      const from = weekDays(w)[0] < today ? today : weekDays(w)[0];
      const to = weekDays(w)[6] > lastAllowed ? lastAllowed : weekDays(w)[6];
      const count = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
      startLoading(async () => {
        const result = count > 0 ? await fetchRescheduleSlots(turn.token, from, count) : [];
        if (gen !== generation.current) return;
        inFlight.current.delete(w);
        const next: Record<string, string[]> = {};
        for (let i = 0; i < count; i++) next[addDays(from, i)] = [];
        for (const sl of result) (next[sl.day] ??= []).push(sl.slot);
        // El horario actual no se ofrece (sería "cambiar" al mismo).
        if (next[turn.date]) next[turn.date] = next[turn.date].filter((s) => s !== turn.start);
        setSlotsByDay((prev) => ({ ...prev, ...next }));
        setLoadedWeeks((prev) => ({ ...prev, [w]: true }));
      });
    }
    // weekDays depende de firstMonday (derivado de today).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn.token, turn.date, turn.start, today, lastAllowed, week, chosenWeek, searching, autoWeek, maxWeek, loadedWeeks]);

  const firstAvailable = days.find((d) => (slotsByDay[d]?.length ?? 0) > 0) ?? null;
  const selectedDay = day ?? firstAvailable;
  const daySlots = selectedDay ? (slotsByDay[selectedDay] ?? []) : [];
  const weekLoaded = !!loadedWeeks[week];
  const noSlotsThisWeek = weekLoaded && !firstAvailable && !(chosenWeek === null && searching);
  const ready = !!selectedDay && !!time;

  const save = () => {
    if (!selectedDay || !time) return;
    setSlotError(null);
    startSaving(async () => {
      const result = await rescheduleTurn(turn.token, selectedDay, time);
      if (onDone(result) || result.ok) return;
      setSlotError(result.message);
      if (result.code === "slot") {
        setTime(null);
        resetSlots();
      }
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <BackLink onClick={onBack}>Volver a mi turno</BackLink>

      {/* Antes / después */}
      <section className="flex flex-col gap-2 rounded-2xl bg-card p-4 ring-1 ring-border sm:p-5">
        <h2 className="mb-1 text-lg font-semibold">Cambiar el horario</h2>
        <SlotRow label="Tu turno actual" date={turn.date} time={turn.start} tone="old" />
        <ArrowDown className="mx-auto size-4 text-faint" aria-hidden="true" />
        <SlotRow
          label="Nuevo horario"
          date={ready ? selectedDay : null}
          time={ready ? time : null}
          tone="new"
          placeholder="Elegí un día y un horario acá abajo."
        />
        <p className="mt-1 text-xs text-muted-foreground">
          Mismo servicio ({turn.serviceName}) y con la misma persona.
        </p>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl bg-card p-4 ring-1 ring-primary/30 shadow-[0_8px_30px_-18px_rgb(30_64_175/0.45)] sm:p-5">
        <WeekPicker
          week={week}
          maxWeek={maxWeek}
          days={days}
          today={today}
          lastAllowed={lastAllowed}
          slotsByDay={slotsByDay}
          selectedDay={selectedDay}
          loading={loading && !weekLoaded}
          onWeek={(w) => {
            setChosenWeek(w);
            setDay(null);
            setTime(null);
          }}
          onDay={(d) => {
            setDay(d);
            setTime(null);
          }}
        />
        {noSlotsThisWeek && (
          <p className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-inset px-3 py-2.5 text-sm text-muted-foreground">
            {week < maxWeek ? "No hay horarios libres esta semana." : `No quedan horarios libres en los próximos ${maxDays} días.`}
            {week < maxWeek && (
              <button
                type="button"
                onClick={() => {
                  setChosenWeek(week + 1);
                  setDay(null);
                  setTime(null);
                }}
                className="flex items-center gap-1 font-semibold text-primary hover:underline"
              >
                Ver la siguiente <ChevronRight className="size-4" />
              </button>
            )}
          </p>
        )}

        <div className="flex flex-col gap-3 border-t pt-4">
          {slotError && (
            <p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2.5 text-sm text-warning">
              <AlertCircle className="mt-0.5 size-4 shrink-0" /> {slotError}
            </p>
          )}
          {!selectedDay ? (
            <p className="text-sm text-muted-foreground">
              {loading ? "Buscando horarios libres…" : "Tocá un día con lugares libres para ver los horarios."}
            </p>
          ) : (
            <>
              <p className="text-[15px] font-semibold">
                Horarios libres del {WEEKDAYS_LONG[weekdayOf(selectedDay)].toLowerCase()} {Number(selectedDay.slice(8, 10))}
              </p>
              {[
                ["Mañana", daySlots.filter((s) => s < "13:00")],
                ["Tarde", daySlots.filter((s) => s >= "13:00")],
              ].map(([label, list]) =>
                (list as string[]).length ? (
                  <div key={label as string} className="flex flex-col gap-2">
                    <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label as string}</span>
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                      {(list as string[]).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setTime(s);
                            setSlotError(null);
                          }}
                          aria-pressed={time === s}
                          className={cn(
                            "h-11 rounded-xl border text-[15px] font-medium font-mono tabular transition-colors",
                            time === s
                              ? "border-primary bg-primary font-semibold text-primary-foreground"
                              : "border-line-strong bg-card hover:border-primary/60 hover:bg-primary-soft",
                          )}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null,
              )}
            </>
          )}
        </div>
      </section>

      <BottomBar
        title={turn.serviceName}
        subtitle={
          ready ? (
            <>
              Nuevo: {selectedDay === today ? "Hoy" : `${WEEKDAYS_SHORT[weekdayOf(selectedDay!)]} ${Number(selectedDay!.slice(8, 10))}`} ·{" "}
              <span className="font-mono tabular">{time}</span>
            </>
          ) : (
            <>
              Ahora: {WEEKDAYS_SHORT[weekdayOf(turn.date)]} {Number(turn.date.slice(8, 10))} ·{" "}
              <span className="font-mono tabular">{turn.start}</span>
            </>
          )
        }
      >
        <BarButton type="button" disabled={!ready || saving} onClick={save}>
          {saving && <Loader2 className="size-4 animate-spin" />}
          {saving ? "Cambiando…" : ready ? "Cambiar turno" : selectedDay ? "Elegí un horario" : "Elegí un día"}
        </BarButton>
      </BottomBar>
    </div>
  );
}
