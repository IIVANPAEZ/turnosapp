"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  CalendarX,
  Check,
  ChevronRight,
  Info,
  Loader2,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDuration, formatPYG } from "@/lib/format";
import type { ClientTurn } from "@/lib/public/turn";
import { cancelTurn, confirmTurn, fetchRescheduleSlots, rescheduleTurn, type TurnActionResult } from "@/lib/public/turn-actions";
import { buildIcs, downloadIcs } from "@/lib/public/ics";
import { addDays, MONTHS_LONG, MONTHS_SHORT, startOfWeek, WEEKDAYS_LONG, WEEKDAYS_SHORT, weekdayOf } from "@/lib/time/zone";
import { relativeDay, whatsAppLink } from "@/lib/whatsapp";
import { BottomBar, StepTitle, WeekPicker } from "@/components/public/booking-parts";

type Mode = "view" | "reschedule" | "cancel";
type Done = "confirmed" | "cancelled" | "rescheduled" | null;

const longDay = (d: string) =>
  `${WEEKDAYS_LONG[weekdayOf(d)]} ${Number(d.slice(8, 10))} de ${MONTHS_LONG[Number(d.slice(5, 7)) - 1]}`;

const STATUS_LABEL: Record<ClientTurn["status"], { label: string; tone: "ok" | "wait" | "off" }> = {
  pending: { label: "Por confirmar", tone: "wait" },
  confirmed: { label: "Confirmado", tone: "ok" },
  in_progress: { label: "En curso", tone: "ok" },
  completed: { label: "Realizado", tone: "off" },
  cancelled: { label: "Cancelado", tone: "off" },
  no_show: { label: "No asistió", tone: "off" },
};

export function TurnView({ turn, today, maxDays }: { turn: ClientTurn; today: string; maxDays: number }) {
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
    <div className="flex flex-col gap-6" aria-live="polite">
      {done && <DoneNotice done={done} turn={turn} />}

      {!done && turn.wasRescheduled && active && (
        <Notice tone="info" icon={Info}>
          Este turno se cambió de horario. Estos son los datos actualizados.
        </Notice>
      )}

      <TurnCard turn={turn} />

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}

      {active && !past ? (
        <div className="flex flex-col gap-3">
          {turn.canConfirm && (
            <button
              type="button"
              onClick={confirm}
              disabled={pending}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground transition-opacity disabled:opacity-60"
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-5" strokeWidth={2.5} />}
              {pending ? "Confirmando…" : "Confirmo que voy"}
            </button>
          )}
          {turn.status === "confirmed" && done !== "confirmed" && (
            <p className="flex items-center justify-center gap-2 text-sm text-success">
              <Check className="size-4" strokeWidth={2.5} />
              {turn.clientAction === "confirmed" ? "Ya confirmaste que venís." : "Tu turno está confirmado."}
            </p>
          )}

          {(turn.canReschedule || turn.canChange) && (
            <div className="grid gap-2 sm:grid-cols-2">
              {turn.canReschedule && (
                <SecondaryButton onClick={() => goTo("reschedule")} icon={CalendarClock}>
                  Cambiar horario
                </SecondaryButton>
              )}
              {turn.canChange && (
                <SecondaryButton onClick={() => goTo("cancel")} icon={CalendarX} danger className={!turn.canReschedule ? "sm:col-span-2" : undefined}>
                  Cancelar turno
                </SecondaryButton>
              )}
            </div>
          )}

          <p className="text-center text-xs text-muted-foreground">
            {turn.canChange ? (
              <>
                Podés {turn.canReschedule ? "cambiar o cancelar" : "cancelar"} desde acá hasta{" "}
                {relativeDay(turn.changeUntil.date, today)} a las {turn.changeUntil.time}.
                {!turn.canReschedule && " Por ahora el horario no se puede cambiar desde acá: escribile al negocio."}
              </>
            ) : (
              <>Ya pasó el plazo para cambiar o cancelar desde acá. Si necesitás algo, escribile al negocio.</>
            )}
          </p>
        </div>
      ) : (
        turn.status === "cancelled" &&
        b.bookingEnabled && (
          <a
            href={`/${b.slug}`}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Reservar otro turno <ChevronRight className="size-4" />
          </a>
        )
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        {active && !past && (
          <SecondaryButton onClick={addToCalendar} icon={CalendarPlus} className="sm:flex-1">
            Agregar a mi calendario
          </SecondaryButton>
        )}
        {contact && (
          <a
            href={contact}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-success/30 bg-success-soft font-medium text-success transition-colors hover:bg-success/20 sm:flex-1"
          >
            <MessageCircle className="size-4" /> Escribir al negocio
          </a>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tarjeta del turno y avisos
// ---------------------------------------------------------------------------

function TurnCard({ turn }: { turn: ClientTurn }) {
  const s = STATUS_LABEL[turn.status];
  const off = s.tone === "off";
  return (
    <div className={cn("overflow-hidden rounded-2xl border bg-card", off && "opacity-80")}>
      <div className="flex items-center gap-4 p-4">
        <div
          className={cn(
            "flex w-14 shrink-0 flex-col items-center rounded-xl py-2",
            off ? "bg-inset text-muted-foreground" : "bg-primary-soft text-primary",
          )}
        >
          <span className="text-[11px] uppercase">{WEEKDAYS_SHORT[weekdayOf(turn.date)]}</span>
          <span className="text-xl leading-tight font-semibold tabular">{Number(turn.date.slice(8, 10))}</span>
          <span className="text-[11px]">{MONTHS_SHORT[Number(turn.date.slice(5, 7)) - 1]}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className={cn("font-medium", turn.status === "cancelled" && "line-through decoration-faint")}>{turn.serviceName}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {longDay(turn.date)} · <span className="font-mono tabular">{turn.start}</span>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatDuration(turn.durationMinutes)} · {turn.priceType === "from" && "desde "}
            {formatPYG(turn.price)}
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
            s.tone === "ok" && "bg-success-soft text-success",
            s.tone === "wait" && "bg-primary-soft text-primary",
            s.tone === "off" && "bg-inset text-muted-foreground",
          )}
        >
          {s.label}
        </span>
      </div>
      {turn.business.place && (
        <p className="flex items-center gap-1.5 border-t px-4 py-3 text-sm text-muted-foreground">
          <MapPin className="size-4 text-faint" /> {turn.business.place}
        </p>
      )}
    </div>
  );
}

function DoneNotice({ done, turn }: { done: NonNullable<Done>; turn: ClientTurn }) {
  if (done === "cancelled") {
    return (
      <Notice tone="info" icon={Check}>
        Listo, cancelaste tu turno. {turn.business.name} ya está al tanto.
      </Notice>
    );
  }
  if (done === "rescheduled") {
    return (
      <Notice tone="ok" icon={Check}>
        ¡Listo, cambiaste el horario! Abajo están los datos nuevos; {turn.business.name} ya está al tanto.
      </Notice>
    );
  }
  return (
    <Notice tone="ok" icon={Check}>
      ¡Gracias, {turn.clientName}! Confirmaste tu turno. Te esperamos.
    </Notice>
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
        tone === "info" && "border-primary/30 bg-primary-soft text-foreground",
        tone === "warn" && "border-warning/30 bg-warning-soft text-warning",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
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
        "flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border bg-card font-medium transition-colors hover:border-line-strong",
        danger && "text-destructive hover:border-destructive/40",
        className,
      )}
    >
      <Icon className="size-4" /> {children}
    </button>
  );
}

function BackLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4" /> {children}
    </button>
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
    <div className="flex flex-col gap-6">
      <BackLink onClick={onBack}>Volver a mi turno</BackLink>
      <TurnCard turn={turn} />
      <section className="flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
        <h2 className="font-medium">
          ¿Cancelar tu turno {relativeDay(turn.date, today).replace(/^el /, "del ").replace(/^(hoy|mañana)$/, "de $1")}?
        </h2>
        <p className="text-sm text-muted-foreground">El horario queda libre para otra persona.</p>
        <label htmlFor="cancel-reason" className="text-sm">
          Motivo <span className="text-muted-foreground">(opcional)</span>
        </label>
        <input
          id="cancel-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={120}
          placeholder="Ej.: me surgió un imprevisto"
          className="h-11 rounded-lg border bg-background px-3 text-[15px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        {error && (
          <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" /> {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onBack}
            className="h-11 rounded-xl px-4 font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            No, volver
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
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <BackLink onClick={onBack}>Volver a mi turno</BackLink>
        <p className="text-sm text-muted-foreground">
          Ahora: {turn.serviceName}, {longDay(turn.date).toLowerCase()} a las{" "}
          <span className="font-mono tabular">{turn.start}</span>. Elegí el nuevo horario con la misma persona.
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <StepTitle n={1} title="Elegí el día" />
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
          <p className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-2.5 text-sm text-muted-foreground">
            {week < maxWeek ? "No hay horarios libres esta semana." : `No quedan horarios libres en los próximos ${maxDays} días.`}
            {week < maxWeek && (
              <button
                type="button"
                onClick={() => {
                  setChosenWeek(week + 1);
                  setDay(null);
                  setTime(null);
                }}
                className="flex items-center gap-1 font-medium text-primary hover:underline"
              >
                Ver la siguiente <ChevronRight className="size-4" />
              </button>
            )}
          </p>
        )}
      </section>

      <section className={cn("flex flex-col gap-3", !selectedDay && "opacity-50")}>
        <StepTitle n={2} title="Elegí el horario" />
        {slotError && (
          <p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2.5 text-sm text-warning">
            <AlertCircle className="mt-0.5 size-4 shrink-0" /> {slotError}
          </p>
        )}
        {!selectedDay ? (
          <p className="text-sm text-muted-foreground">{loading ? "Buscando horarios libres…" : "Elegí un día."}</p>
        ) : (
          <div className="flex flex-col gap-3">
            {[
              ["Mañana", daySlots.filter((s) => s < "13:00")],
              ["Tarde", daySlots.filter((s) => s >= "13:00")],
            ].map(([label, list]) =>
              (list as string[]).length ? (
                <div key={label as string} className="flex flex-col gap-2">
                  <span className="text-xs text-muted-foreground">{label as string}</span>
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
                          "h-11 rounded-xl border font-mono text-[15px] transition-colors tabular",
                          time === s ? "border-primary bg-primary font-semibold text-primary-foreground" : "bg-card hover:border-line-strong",
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null,
            )}
          </div>
        )}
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
            "Elegí día y horario"
          )
        }
      >
        <button
          type="button"
          disabled={!ready || saving}
          onClick={save}
          className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition-opacity disabled:opacity-50"
        >
          {saving && <Loader2 className="size-4 animate-spin" />}
          {saving ? "Cambiando…" : "Cambiar turno"}
        </button>
      </BottomBar>
    </div>
  );
}
