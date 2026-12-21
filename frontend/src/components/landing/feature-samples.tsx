"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { CalendarX2, Check, Clock } from "lucide-react";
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

/** Reserva: el cliente elige el servicio, el día y el horario, uno detrás de otro. */
export function BookingSample() {
  const { ref, step } = usePlay([500, 1300, 2100]);
  const slots = ["08:00", "08:30", "09:00", "10:30", "11:00", "14:00", "15:30", "16:00"];
  return (
    <div ref={ref} className="rounded-2xl bg-card p-5 shadow-[var(--card-shadow)] ring-1 ring-border" aria-hidden="true">
      <p className="text-xs text-muted-foreground">turno-py.com/barberia-el-centro</p>
      <p className="mt-1 font-semibold">Barbería El Centro</p>
      <motion.div
        animate={step >= 1 ? tap : undefined}
        className={cn(
          "mt-4 flex items-center justify-between rounded-xl px-3 py-2.5 ring-1 transition-colors duration-300",
          step >= 1 ? "bg-primary-soft ring-primary/30" : "bg-card ring-border",
        )}
      >
        <span className="text-sm font-medium">Corte y barba</span>
        <span className="text-xs text-muted-foreground tabular-nums">45 min · Gs. 70.000</span>
      </motion.div>
      <div className="mt-4 flex gap-1.5">
        {["Lun 14", "Mar 15", "Mié 16", "Jue 17"].map((d, i) => {
          const on = i === 1 && step >= 2;
          return (
            <motion.span
              key={d}
              animate={on ? tap : undefined}
              className={cn(
                "flex-1 rounded-lg py-2 text-center text-xs transition-colors duration-300",
                on ? "bg-primary font-medium text-primary-foreground" : "bg-inset text-muted-foreground",
              )}
            >
              {d}
            </motion.span>
          );
        })}
      </div>
      {/* Los horarios aparecen cuando ya hay día elegido. */}
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {slots.map((t, i) => {
          const on = t === "10:30" && step >= 3;
          return (
            <motion.span
              key={t}
              initial={false}
              animate={step >= 2 ? { opacity: 1, y: 0 } : { opacity: 0.35, y: 0 }}
              transition={{ duration: 0.3, delay: step === 2 ? i * 0.04 : 0, ease: EASE }}
              className={cn(
                "rounded-lg py-1.5 text-center text-xs font-medium tabular-nums ring-1 transition-colors duration-300",
                on ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-border",
              )}
            >
              {t}
            </motion.span>
          );
        })}
      </div>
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

/** Mi turno: el cliente toca "Confirmo que voy" y el turno pasa a Confirmado. */
export function ManageSample() {
  const { ref, step } = usePlay([900, 1250]);
  const confirmed = step >= 2;
  return (
    <div ref={ref} className="rounded-2xl bg-card p-5 shadow-[var(--card-shadow)] ring-1 ring-border" aria-hidden="true">
      <p className="text-xs text-muted-foreground">Tu turno en Barbería El Centro</p>
      <p className="mt-1 text-lg font-semibold">Martes 15 · 10:30</p>
      <p className="text-sm text-muted-foreground">Barba · 30 min</p>
      <motion.span
        key={confirmed ? "si" : "no"}
        initial={confirmed ? { scale: 0.8, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.35, ease: EASE }}
        className={cn(
          "mt-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
          confirmed ? "bg-success-soft text-success" : "bg-primary-soft text-primary",
        )}
      >
        {confirmed && <Check className="size-3" strokeWidth={3} />}
        {confirmed ? "Confirmado" : "Por confirmar"}
      </motion.span>
      <div className="mt-4 flex flex-col gap-2">
        <motion.span
          animate={step === 1 ? tap : undefined}
          className={cn(
            "flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-colors duration-300",
            confirmed ? "bg-success-soft text-success" : "bg-primary text-primary-foreground",
          )}
        >
          <Check className="size-4" /> {confirmed ? "Confirmaste que vas" : "Confirmo que voy"}
        </motion.span>
        <div className="grid grid-cols-2 gap-2">
          <span className="flex h-10 items-center justify-center gap-1.5 rounded-lg bg-inset text-sm font-medium">
            <Clock className="size-4" /> Cambiar
          </span>
          <span className="flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-medium text-destructive ring-1 ring-border">
            <CalendarX2 className="size-4" /> Cancelar
          </span>
        </div>
      </div>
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
