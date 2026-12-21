"use client";

import { useEffect, useRef, useState } from "react";
import { MotionConfig, motion, useInView, type Variants } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Animaciones de la landing (Motion). Pocas y con sentido:
 * 1. La portada entra en orden (titular → texto → botones → muestra del panel).
 * 2. "Antes y después": el chat llega mensaje por mensaje y termina en el turno perdido;
 *    del otro lado, los turnos llegan desordenados y se acomodan solos por hora ("siempre en orden").
 * 3. "Cómo funciona": los pasos aparecen uno detrás de otro y la línea que los une se dibuja.
 * Con "reducir movimiento" (MotionConfig reducedMotion="user") todo aparece sin desplazarse.
 */

/** Curva de frenado suave (sale rápido y se asienta). */
export const EASE = [0.22, 1, 0.36, 1] as const;

export function LandingMotion({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

// --- 1. Portada ---------------------------------------------------------------

const heroGroup: Variants = {
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};
const heroItem: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

/** Grupo de la portada: sus `HeroItem` entran escalonados al cargar la página. */
export function HeroGroup({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <motion.div className={className} variants={heroGroup} initial="hidden" animate="show">
      {children}
    </motion.div>
  );
}

export function HeroItem({
  className,
  children,
  as = "div",
}: {
  className?: string;
  children: React.ReactNode;
  as?: "div" | "span";
}) {
  const Tag = as === "span" ? motion.span : motion.div;
  return (
    <Tag className={className} variants={heroItem}>
      {children}
    </Tag>
  );
}

/** La muestra del panel: sube y se asienta un poco después del texto. */
export function HeroPanel({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, delay: 0.35, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

// --- 2. Antes y después -------------------------------------------------------

/** El chat de WhatsApp de siempre: los mensajes llegan de a uno y termina en el aviso del turno perdido. */
export function ChatReplay({ messages, ending }: { messages: { text: string; mine?: boolean }[]; ending: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  return (
    <div ref={ref} className="mt-5 flex flex-col gap-2 rounded-2xl bg-inset p-4" aria-hidden="true">
      {messages.map((m, i) => (
        <motion.span
          key={m.text}
          initial={{ opacity: 0, y: 10, scale: 0.96 }}
          animate={inView ? { opacity: 1, y: 0, scale: 1 } : undefined}
          transition={{ duration: 0.35, delay: 0.15 + i * 0.42, ease: EASE }}
          style={{ transformOrigin: m.mine ? "100% 100%" : "0% 100%" }}
          className={cn(
            "max-w-[80%] rounded-xl px-3 py-1.5 text-sm shadow-sm",
            m.mine ? "ml-auto rounded-tr-sm bg-[#d9fdd3] text-[#111b21]" : "mr-auto rounded-tl-sm bg-card",
          )}
        >
          {m.text}
        </motion.span>
      ))}
      <motion.span
        initial={{ opacity: 0, y: 6 }}
        animate={inView ? { opacity: 1, y: 0 } : undefined}
        transition={{
          duration: 0.4,
          delay: 0.25 + messages.length * 0.42,
          ease: EASE,
        }}
        className="mt-1 self-center rounded-full bg-warning-soft px-3 py-1 text-xs font-medium text-warning"
      >
        {ending}
      </motion.span>
    </div>
  );
}

export type DayRow = {
  time: string;
  when: string;
  name: string;
  service: string;
  chip: { label: string; className: string };
};

/**
 * Los turnos del día llegan desordenados y se acomodan solos por hora: lo que promete "siempre en orden".
 * Arranca cuando se ve (después del chat de al lado, en pantallas anchas).
 */
export function OrderedDay({ rows, scrambled, delay = 1.4 }: { rows: DayRow[]; scrambled: number[]; delay?: number }) {
  const ref = useRef<HTMLUListElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [sorted, setSorted] = useState(false);
  useEffect(() => {
    if (!inView) return;
    const t = setTimeout(() => setSorted(true), delay * 1000);
    return () => clearTimeout(t);
  }, [inView, delay]);

  const order = sorted ? rows.map((_, i) => i) : scrambled;
  return (
    <ul ref={ref} className="divide-y">
      {order.map((i) => {
        const a = rows[i];
        return (
          <motion.li
            key={a.time}
            layout
            transition={{ layout: { duration: 0.7, ease: EASE } }}
            className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 bg-card px-4 py-2.5"
          >
            <span className="leading-tight">
              <span className="block text-sm font-semibold tabular-nums">{a.time}</span>
              <span className={cn("block text-[11px]", i === 0 ? "text-primary" : "text-muted-foreground")}>
                {a.when}
              </span>
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold">{a.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{a.service}</span>
            </span>
            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", a.chip.className)}>
              {a.chip.label}
            </span>
          </motion.li>
        );
      })}
    </ul>
  );
}

/** Los beneficios: cada tilde se marca cuando la lista ya está ordenada. */
export function Gains({ items, delay = 2.2 }: { items: string[]; delay?: number }) {
  const ref = useRef<HTMLUListElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  return (
    <ul ref={ref} className="mt-6 flex flex-col gap-2.5">
      {items.map((t, i) => (
        <li key={t} className="flex items-center gap-2.5 text-sm font-medium">
          <motion.span
            initial={{ scale: 0.4, opacity: 0 }}
            animate={inView ? { scale: 1, opacity: 1 } : undefined}
            transition={{ duration: 0.35, delay: delay + i * 0.15, ease: EASE }}
            className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
          >
            <Check className="size-3" strokeWidth={3} aria-hidden="true" />
          </motion.span>
          {t}
        </li>
      ))}
    </ul>
  );
}

// --- 3. Cómo funciona ---------------------------------------------------------

/** Un paso: aparece en su turno (el 1, después el 2, después el 3). */
export function StepReveal({
  index,
  className,
  children,
}: {
  index: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.li
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.6, delay: index * 0.18, ease: EASE }}
    >
      {children}
    </motion.li>
  );
}

/** La línea que une un paso con el siguiente: se dibuja de izquierda a derecha. */
export function StepLine({ index }: { index: number }) {
  return (
    <motion.span
      aria-hidden="true"
      className="hidden h-px flex-1 origin-left bg-line-strong md:block"
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.6, delay: 0.3 + index * 0.18, ease: EASE }}
    />
  );
}
