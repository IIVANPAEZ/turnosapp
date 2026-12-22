"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { EASE } from "@/components/landing/motion";
import {
  MockButton,
  MockContext,
  MockField,
  MockHeader,
  MockPanel,
  MockServiceRow,
  MockSlots,
  MockStepper,
  MockSuccess,
  MockWeek,
  PhoneFrame,
  type MockService,
} from "@/components/landing/booking-mock";

/**
 * El cliente reservando desde su celular, en la portada: elige Barba → hoy → 17:00 → sus datos → ¡Listo!
 * Es la misma reserva que después le entra al panel ("Nueva reserva online · Carlos Duarte · Barba · hoy 17:00").
 * `playing`: corre los pasos y avisa con `onDone` al llegar a la confirmación. Quieta (`playing` false), muestra `rest`.
 */

const SERVICES: MockService[] = [
  { name: "Corte de cabello", minutes: "45 min", price: "Gs. 60.000", from: true },
  { name: "Barba", minutes: "30 min", price: "Gs. 40.000" },
  { name: "Corte y barba", minutes: "60 min", price: "Gs. 90.000" },
];

const WEEK = [
  { short: "Hoy", n: 18, free: "6 libres" },
  { short: "Sáb", n: 19, free: "9 libres" },
  { short: "Lun", n: 21, free: "14 libres" },
  { short: "Mar", n: 22, free: "14 libres" },
  { short: "Mié", n: 23, free: "12 libres" },
];

const SLOTS = ["16:00", "16:30", "17:00", "17:30", "18:00", "18:30"];

/** Cuánto dura cada pantalla antes de pasar a la siguiente (la última, la confirmación, se queda). */
const TIMES = [1300, 750, 1100, 800, 1400];
export const LAST_STAGE = TIMES.length;

export function PhoneBooking({
  playing,
  rest = LAST_STAGE,
  onDone,
  className,
}: {
  playing: boolean;
  /** Pantalla cuando está quieta (por defecto, la confirmación). */
  rest?: number;
  onDone?: () => void;
  className?: string;
}) {
  const [stage, setStage] = useState(playing ? 0 : rest);

  useEffect(() => {
    if (!playing) return;
    if (stage >= LAST_STAGE) {
      onDone?.();
      return;
    }
    const t = setTimeout(() => setStage((s) => s + 1), TIMES[stage]);
    return () => clearTimeout(t);
  }, [playing, stage, onDone]);

  const screen = stage <= 1 ? "service" : stage <= 3 ? "slot" : stage === 4 ? "details" : "done";

  return (
    <PhoneFrame className={className}>
      <MockHeader name="Barbería El Centro" category="Barbería" initial="B" />
      <MockStepper current={screen === "service" ? 1 : screen === "slot" ? 2 : 3} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={screen}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          transition={{ duration: 0.35, ease: EASE }}
        >
          {screen === "service" && (
            <MockPanel step={1} title="¿Qué te vas a hacer?">
              <div className="flex flex-col gap-1.5">
                {SERVICES.map((s) => (
                  <MockServiceRow key={s.name} service={s} selected={stage === 1 && s.name === "Barba"} />
                ))}
              </div>
            </MockPanel>
          )}
          {screen === "slot" && (
            <MockPanel step={2} title="Elegí el día y el horario">
              <MockContext>Barba · 30 min · Gs. 40.000</MockContext>
              <MockWeek days={WEEK} selected={0} />
              <p className="mt-2.5 border-t pt-2 text-[10px] font-semibold">Hoy, viernes 18</p>
              <MockSlots className="mt-1.5" label="Tarde" slots={SLOTS} selected={stage === 3 ? "17:00" : null} />
            </MockPanel>
          )}
          {screen === "details" && (
            <MockPanel step={3} title="Tus datos">
              <MockContext>
                <span className="font-medium text-foreground">Barba</span> · Hoy · 17:00
              </MockContext>
              <div className="flex flex-col gap-2">
                <MockField label="Nombre y apellido" value="Carlos Duarte" />
                <MockField label="Celular (WhatsApp)" value="0981 456 789" />
              </div>
              <MockButton className="mt-3">Confirmar reserva</MockButton>
            </MockPanel>
          )}
          {screen === "done" && (
            <MockSuccess
              pending
              facts={[
                ["Servicio", "Barba"],
                ["Fecha", "Hoy, viernes 18"],
                ["Horario", "17:00 a 17:30"],
                ["Precio", "Gs. 40.000"],
              ]}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </PhoneFrame>
  );
}
