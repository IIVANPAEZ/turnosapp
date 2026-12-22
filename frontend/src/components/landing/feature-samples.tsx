"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { CalendarClock, CalendarX2, Check, Clock } from "lucide-react";
import { PhoneFrame } from "@/components/landing/booking-mock";
import { LAST_STAGE, PhoneBooking } from "@/components/landing/phone-booking";
import { EASE } from "@/components/landing/motion";
import { cn } from "@/lib/utils";
import { DEFAULT_TEMPLATES, turnLinkLine } from "@/lib/whatsapp";

/**
 * Muestras de "Menos mensajes, menos turnos perdidos": cada una actúa lo que promete su texto,
 * una sola vez, cuando entra en pantalla. Con "reducir movimiento" se ven directo en su estado final.
 */

/** Paso actual de una muestra: 0 al principio; avanza según `times` (ms desde que se ve). */
function usePlay(times: number[]) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.55 });
  const [step, setStep] = useState(0);
  const key = times.join(",");
  useEffect(() => {
    if (!inView) return;
    const ms = key.split(",").map(Number);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(() => setStep(ms.length), 0);
      return () => clearTimeout(t);
    }
    const timers = ms.map((t, i) => setTimeout(() => setStep(i + 1), t));
    return () => timers.forEach(clearTimeout);
  }, [inView, key]);
  return { ref, step };
}

/** Un elemento que se "toca": se achica un instante y vuelve. */
const tap = { scale: [1, 0.94, 1], transition: { duration: 0.35, ease: EASE } };

/** Reserva: el cliente elige el servicio, el día y el horario, uno detrás de otro, hasta "¡Listo!" (la página real, en un celular). */
export function BookingSample() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  // Con "reducir movimiento": directo en "¡Listo!".
  const reduced = useReducedMotion();
  return (
    <div ref={ref} className="flex justify-center">
      <PhoneBooking key={String(reduced)} playing={inView && !reduced} rest={reduced ? LAST_STAGE : 0} />
    </div>
  );
}

/** Recordatorio: llega el mensaje, se lee (tildes azules), el cliente escribe y contesta. */
export function ReminderSample() {
  const { ref, step } = usePlay([400, 1300, 1900, 3100]);
  const text = DEFAULT_TEMPLATES.reminder
    .replace("{nombre}", "Carlos")
    .replace("{servicio}", "Barba")
    .replace("{dia}", "mañana")
    .replace("{hora}", "10:30")
    .replace("{negocio}", "Barbería El Centro");
  return (
    <div ref={ref} className="flex min-h-[16.25rem] flex-col gap-3 rounded-2xl bg-[#e9efe6] p-5 ring-1 ring-border" aria-hidden="true">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-full bg-raised text-xs font-semibold text-muted-foreground">
          CD
        </span>
        <span className="text-sm font-medium">Carlos Duarte</span>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={step >= 1 ? { opacity: 1, y: 0, scale: 1 } : undefined}
        transition={{ duration: 0.4, ease: EASE }}
        style={{ transformOrigin: "100% 100%" }}
        className="ml-auto max-w-[85%] rounded-xl rounded-tr-sm bg-[#d9fdd3] px-3 py-2 text-sm text-[#111b21] shadow-sm"
      >
        {text}
        <span className="mt-2 block text-[#3b4a54]">{turnLinkLine("turno-py.com/t/…")}</span>
        <span className="mt-1 block text-right text-[10px] text-[#667781]">
          18:02 <span className={cn("transition-colors duration-300", step >= 2 && "text-[#53bdeb]")}>✓✓</span>
        </span>
      </motion.div>
      <AnimatePresence mode="wait" initial={false}>
        {step === 3 && (
          <motion.div
            key="escribiendo"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            className="flex w-fit gap-1 rounded-xl rounded-tl-sm bg-card px-3 py-3 shadow-sm"
          >
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="size-1.5 rounded-full bg-[#8696a0]"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
              />
            ))}
          </motion.div>
        )}
        {step >= 4 && (
          <motion.div
            key="respuesta"
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.4, ease: EASE }}
            style={{ transformOrigin: "0% 100%" }}
            className="max-w-[60%] rounded-xl rounded-tl-sm bg-card px-3 py-2 text-sm text-[#111b21] shadow-sm"
          >
            ¡Gracias! Ahí estoy 👍
            <span className="mt-1 block text-right text-[10px] text-[#667781]">18:05</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Mi turno (la pantalla real, en un celular): el cliente toca "Confirmo que voy" y el turno pasa a Confirmado. */
export function ManageSample() {
  const { ref, step } = usePlay([1100, 1500]);
  const confirmed = step >= 2;
  return (
    <div ref={ref} className="flex justify-center">
      <PhoneFrame>
        <div className="flex items-center gap-2.5 border-b bg-card px-3.5 pt-9 pb-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft font-heading text-sm font-semibold text-primary ring-1 ring-border">
            B
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate font-heading text-[13px] font-semibold">Barbería El Centro</p>
            <p className="mt-0.5 text-[10px] text-muted-foreground">Hola Carlos, este es tu turno</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 px-3 pt-3">
          {/* Estado: azul "Por confirmar" → verde "Confirmado" */}
          <div
            className={cn(
              "flex items-center gap-2 rounded-xl px-2.5 py-2 ring-1 transition-colors duration-500",
              confirmed ? "bg-success-soft ring-success/25" : "bg-primary-soft ring-primary/20",
            )}
          >
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full text-primary-foreground transition-colors duration-500",
                confirmed ? "bg-success" : "bg-primary",
              )}
            >
              {confirmed ? <Check className="size-3.5" strokeWidth={3} /> : <Clock className="size-3.5" strokeWidth={2.5} />}
            </span>
            <div className="min-w-0 leading-tight">
              <p className={cn("font-heading text-[11px] font-bold", confirmed ? "text-success" : "text-primary")}>
                {confirmed ? "Confirmado" : "Por confirmar"}
              </p>
              <p className="truncate text-[9px] text-foreground/80">
                {confirmed ? "¡Gracias, Carlos! Te esperamos." : "Avisale al negocio que vas."}
              </p>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl bg-card shadow-[var(--card-shadow)] ring-1 ring-border">
            <div className="px-3 pt-3 pb-2.5">
              <p className="text-[10px] font-semibold">Martes 15 de diciembre</p>
              <p className="font-heading text-[2rem] leading-none font-semibold tracking-tight tabular">10:30</p>
            </div>
            <dl className="grid grid-cols-3 gap-2 border-t bg-inset/40 px-3 py-2">
              {[
                ["Servicio", "Barba"],
                ["Duración", "30 min"],
                ["Precio", "Gs. 40.000"],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-[8px] text-muted-foreground">{label}</dt>
                  <dd className="truncate text-[10px] font-semibold tabular">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-col gap-1.5 border-t p-3">
              <motion.span
                animate={step === 1 ? tap : undefined}
                className={cn(
                  "flex h-8 items-center justify-center gap-1.5 rounded-lg text-[11px] font-semibold transition-colors duration-300",
                  confirmed ? "bg-success-soft text-success" : "bg-primary text-primary-foreground",
                )}
              >
                <Check className="size-3.5" strokeWidth={2.5} /> {confirmed ? "Confirmaste que vas" : "Confirmo que voy"}
              </motion.span>
              <div className="grid grid-cols-2 gap-1.5">
                <span className="flex h-8 items-center justify-center gap-1 rounded-lg border bg-card text-[10px] font-medium">
                  <CalendarClock className="size-3" /> Cambiar
                </span>
                <span className="flex h-8 items-center justify-center gap-1 rounded-lg border bg-card text-[10px] font-medium text-destructive">
                  <CalendarX2 className="size-3" /> Cancelar
                </span>
              </div>
              <p className="flex items-start gap-1.5 rounded-lg bg-inset px-2 py-1.5 text-[9px] text-muted-foreground">
                <Clock className="mt-px size-2.5 shrink-0 text-primary" /> Podés cambiar o cancelar hasta el lunes 14 a las 20:00.
              </p>
            </div>
          </div>
        </div>
      </PhoneFrame>
    </div>
  );
}

/** Ficha del cliente: las visitas aparecen en orden en la línea de tiempo, con lo que se hizo. */
export function ClientRecordSample() {
  const { ref, step } = usePlay([300, 900, 1500]);
  const visits = [
    { day: "8", weekday: "mar", service: "Limpieza", note: "Limpieza completa. Volver en 6 meses para control." },
    { day: "12", weekday: "jue", service: "Consulta", note: "Control de rutina, todo bien. Volver en un año." },
  ];
  return (
    <div ref={ref} className="overflow-hidden rounded-2xl bg-card shadow-[var(--card-shadow)] ring-1 ring-border" aria-hidden="true">
      <div className="px-5 pt-4 pb-3">
        <p className="text-lg font-semibold">Sofía Ramírez</p>
        <p className="text-xs text-muted-foreground tabular-nums">0981 900 003 · 6 visitas · última 8 dic</p>
      </div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={step >= 1 ? { opacity: 1 } : undefined}
        transition={{ duration: 0.4, ease: EASE }}
        className="border-y bg-inset/50 px-5 py-2.5"
      >
        <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">Para tener en cuenta</p>
        <p className="text-sm">Prefiere la tarde. Avisarle por WhatsApp, no llamar.</p>
      </motion.div>
      <ol className="flex flex-col gap-3 px-5 py-4">
        {visits.map((v, i) => (
          <motion.li
            key={v.day}
            initial={{ opacity: 0, x: -10 }}
            animate={step >= i + 2 ? { opacity: 1, x: 0 } : undefined}
            transition={{ duration: 0.45, ease: EASE }}
            className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3"
          >
            <span className="pt-0.5 text-center leading-none">
              <span className="block font-heading text-lg font-semibold tabular-nums">{v.day}</span>
              <span className="mt-1 block text-[10px] text-faint uppercase">{v.weekday}</span>
            </span>
            <div className={cn("relative border-l pl-4", i === visits.length - 1 && "border-transparent")}>
              <span className="absolute top-1.5 -left-[5px] size-2.5 rounded-full bg-primary ring-4 ring-card" />
              <p className="flex items-center justify-between gap-2 text-sm font-medium">
                {v.service}
                <span className="rounded-full bg-raised px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">Finalizado</span>
              </p>
              <div className="mt-1.5 rounded-lg border-l-2 border-primary/40 bg-inset/70 px-3 py-1.5">
                <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">Qué se hizo</p>
                <p className="text-xs leading-relaxed">{v.note}</p>
              </div>
            </div>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
