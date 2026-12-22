"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Globe } from "lucide-react";
import { TodayPanel, type TabKey } from "@/components/today/today-panel";
import { DEMO_HOURS, DEMO_NOW } from "@/components/today/demo-day";
import type { TodayAppointment } from "@/lib/appointments/status";
import { DEFAULT_TIMEZONE } from "@/lib/config";
import { cn } from "@/lib/utils";
import { PhoneBooking } from "@/components/landing/phone-booking";

/**
 * Un rato del día en la portada, en bucle. Primero Carlos reserva Barba para hoy a las 17:00 desde su celular
 * (`PhoneBooking`); recién cuando llega a "¡Listo!", la reserva le entra al panel. Después: corre la hora, entra una reserva online, el cliente confirma,
 * un turno termina y empieza el siguiente. Las pestañas cambian solas.
 * Si la persona toca una pestaña, la muestra se queda quieta y la maneja ella.
 * Con "reducir movimiento" se ve quieta (Carlos ya confirmado) y con los dos avisos.
 */
type Step = {
  now: number;
  tab: TabKey;
  /** Carlos: todavía no reservó (null), reservó (pending) o confirmó. */
  carlos: TodayAppointment["status"] | null;
  /** Diego y Ana ya terminaron (se marcan Finalizado). */
  finished: boolean;
  toast: "booking" | "confirmed" | null;
  ms: number;
};

/**
 * El día de la muestra animada: armado para que cada pestaña que se ve tenga 2 a 4 turnos
 * (sin huecos en blanco y sin que la tarjeta cambie de alto).
 */
const DAY: TodayAppointment[] = [
  { id: "m", start: "10:00", end: "10:30", clientName: "Martín Ruiz", serviceName: "Barba", status: "cancelled" },
  { id: "l", start: "11:00", end: "12:00", clientName: "Marta López", serviceName: "Coloración", status: "pending", rescheduledTo: "jue 14:00" },
  { id: "a", start: "14:10", end: "15:10", clientName: "Ana Martínez", serviceName: "Alisado", status: "confirmed" },
  { id: "d", start: "14:30", end: "15:30", clientName: "Diego Benítez", serviceName: "Corte + barba", status: "confirmed" },
  { id: "s", start: "15:30", end: "16:30", clientName: "Sofía Acosta", serviceName: "Corte de cabello", status: "confirmed" },
  { id: "r", start: "15:45", end: "16:30", clientName: "Daniela Ríos", serviceName: "Manicura", status: "confirmed" },
  { id: "c", start: "17:00", end: "17:30", clientName: "Carlos Duarte", serviceName: "Barba", status: "pending" },
  { id: "f", start: "18:00", end: "18:45", clientName: "Lucas Fernández", serviceName: "Corte + barba", status: "pending" },
];

// En curso: Ana y Diego → Próximos: Sofía, Daniela, Carlos (entra) y Lucas → Atendidos: Ana, Diego, Marta, Martín
// → En curso: Sofía y Daniela.
const STEPS: Step[] = [
  { now: DEMO_NOW, tab: "now", carlos: null, finished: false, toast: null, ms: 2800 },
  { now: DEMO_NOW + 6, tab: "upcoming", carlos: "pending", finished: false, toast: "booking", ms: 3400 },
  { now: DEMO_NOW + 14, tab: "upcoming", carlos: "confirmed", finished: false, toast: "confirmed", ms: 3400 },
  { now: 15 * 60 + 31, tab: "done", carlos: "confirmed", finished: true, toast: null, ms: 3000 },
  { now: 15 * 60 + 52, tab: "now", carlos: "confirmed", finished: true, toast: null, ms: 3600 },
];

function dayAt(step: Step): TodayAppointment[] {
  return DAY.flatMap((a) => {
    if (a.id === "c") return step.carlos ? [{ ...a, status: step.carlos }] : [];
    if ((a.id === "a" || a.id === "d") && step.finished) return [{ ...a, status: "completed" as const }];
    return [a];
  });
}

export function HeroDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  // auto: se mueve sola · user: la persona tocó una pestaña · reduced: "reducir movimiento".
  const [mode, setMode] = useState<"auto" | "user" | "reduced">("auto");
  const [visible, setVisible] = useState(true);
  // Cada vuelta del bucle, el celular arranca de nuevo (otra `key`).
  const [round, setRound] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se decide en el navegador
    if (reduce) setMode("reduced");
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    // En el primer paso se espera al celular (avanza `phoneDone`).
    if (mode !== "auto" || !visible || i === 0) return;
    const t = setTimeout(() => {
      if (i === STEPS.length - 1) setRound((r) => r + 1);
      setI((n) => (n + 1) % STEPS.length);
    }, STEPS[i].ms);
    return () => clearTimeout(t);
  }, [i, mode, visible]);

  const phoneDone = useCallback(() => {
    setTimeout(() => setI((n) => (n === 0 ? 1 : n)), 600);
  }, []);

  const step = STEPS[i];
  const animated = mode === "auto";
  const reduced = mode === "reduced";
  const show = (toast: "booking" | "confirmed") => reduced || (animated && step.toast === toast);

  return (
    <div
      ref={ref}
      className="relative pb-44 sm:pb-24 lg:pb-10 lg:pl-48"
      aria-label="Ejemplo: un cliente reserva desde su celular y el turno aparece en el panel de TurnoPy"
    >
      <TodayPanel
        demo={{
          nowMinutes: step.now,
          // Quieta: la pestaña la elige el panel (o la persona).
          tab: animated ? step.tab : undefined,
          onTabChange: () => setMode((m) => (m === "auto" ? "user" : m)),
        }}
        appointments={dayAt(reduced ? STEPS[2] : step)}
        dateLabel="viernes"
        timeZone={DEFAULT_TIMEZONE}
        hours={DEMO_HOURS}
        className="min-h-[32.5rem] bg-card/80 pb-10 shadow-[0_32px_80px_-32px_var(--shadow-strong)] backdrop-blur-sm lg:min-h-[31rem]"
      />
      {/* El cliente, desde su celular: abajo a la derecha en el celular, a la izquierda del panel en pantalla grande. */}
      <PhoneBooking
        key={reduced ? "quieta" : round}
        playing={animated && visible}
        rest={reduced ? undefined : 0}
        onDone={animated ? phoneDone : undefined}
        className="absolute right-0 bottom-0 origin-bottom-right scale-[0.64] sm:scale-[0.78] lg:right-auto lg:-bottom-2 lg:left-0 lg:origin-bottom-left lg:scale-[0.82]"
      />
      <Toast show={show("confirmed")} className="-top-5 right-3 sm:-right-4">
        <span className="flex size-7 items-center justify-center rounded-full bg-success-soft text-success">
          <Check className="size-4" strokeWidth={2.5} />
        </span>
        <p className="pr-1 text-sm font-medium">Carlos confirmó su turno</p>
      </Toast>
      <Toast show={show("booking")} className="-top-5 left-3 lg:top-auto lg:right-6 lg:bottom-8 lg:left-auto">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Globe className="size-4" />
        </span>
        <div className="pr-1.5 text-sm leading-tight">
          <p className="font-medium">Nueva reserva online</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Carlos Duarte · Barba · <span className="tabular-nums">hoy 17:00</span>
          </p>
        </div>
      </Toast>
    </div>
  );
}

/** Aviso flotante: entra subiendo un poco y se va desvaneciéndose. */
function Toast({ show, className, children }: { show: boolean; className: string; children: React.ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute flex items-center gap-2.5 rounded-xl border bg-popover/95 p-2 shadow-[0_16px_40px_-16px_var(--shadow-strong)] backdrop-blur-md transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none",
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
}
