"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { Briefcase, Check, Clock, Paintbrush, Shapes, Sparkles, Stethoscope, type LucideIcon } from "lucide-react";
import { EASE } from "@/components/landing/motion";
import { cn } from "@/lib/utils";

/**
 * "Para cualquier negocio": cada rubro con un ejemplo de su página de reservas (negocios de ejemplo).
 * Los rubros pasan solos mientras se ve; si la persona toca uno, se queda en ese.
 */

type Rubro = {
  icon: LucideIcon;
  label: string;
  examples: string;
  business: { name: string; category: string; initial: string; link: string };
  services: { name: string; minutes: string; price: string; from?: boolean }[];
};

const RUBROS: Rubro[] = [
  {
    icon: Sparkles,
    label: "Belleza y estética",
    examples: "Peluquería, barbería, uñas",
    business: { name: "Barbería El Centro", category: "Barbería", initial: "B", link: "barberia-el-centro" },
    services: [
      { name: "Corte de cabello", minutes: "45 min", price: "Gs. 60.000", from: true },
      { name: "Barba", minutes: "30 min", price: "Gs. 40.000" },
      { name: "Corte y barba", minutes: "1 h", price: "Gs. 90.000" },
    ],
  },
  {
    icon: Stethoscope,
    label: "Salud",
    examples: "Odontología, kinesiología, nutrición",
    business: { name: "Consultorio Sonrisas", category: "Odontología", initial: "S", link: "consultorio-sonrisas" },
    services: [
      { name: "Consulta y diagnóstico", minutes: "30 min", price: "Gs. 150.000" },
      { name: "Limpieza dental", minutes: "45 min", price: "Gs. 250.000" },
      { name: "Blanqueamiento", minutes: "1 h", price: "Gs. 800.000", from: true },
    ],
  },
  {
    icon: Briefcase,
    label: "Profesionales",
    examples: "Psicólogo, abogado, contador",
    business: { name: "Lic. Ana Ríos", category: "Psicología", initial: "A", link: "lic-ana-rios" },
    services: [
      { name: "Primera entrevista", minutes: "1 h", price: "Gs. 200.000" },
      { name: "Sesión individual", minutes: "50 min", price: "Gs. 180.000" },
      { name: "Sesión online", minutes: "50 min", price: "Gs. 160.000" },
    ],
  },
  {
    icon: Paintbrush,
    label: "Tatuajes y arte",
    examples: "Tatuajes, piercing, maquillaje",
    business: { name: "Tinta Sur Tattoo", category: "Estudio de tatuajes", initial: "T", link: "tinta-sur" },
    services: [
      { name: "Consulta de diseño", minutes: "30 min", price: "Sin costo" },
      { name: "Tatuaje pequeño", minutes: "1 h", price: "Gs. 300.000", from: true },
      { name: "Piercing", minutes: "20 min", price: "Gs. 120.000" },
    ],
  },
  {
    icon: Shapes,
    label: "Otros negocios",
    examples: "Clases, talleres, lo que trabaje con turnos",
    business: { name: "Profe Martín Inglés", category: "Clases particulares", initial: "M", link: "profe-martin" },
    services: [
      { name: "Clase de prueba", minutes: "30 min", price: "Sin costo" },
      { name: "Clase individual", minutes: "1 h", price: "Gs. 100.000" },
      { name: "Preparación de examen", minutes: "1 h 30 min", price: "Gs. 150.000" },
    ],
  },
];

export function AudienceShowcase() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!auto || !inView || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setActive((a) => (a + 1) % RUBROS.length), 3200);
    return () => clearTimeout(t);
  }, [auto, inView, active]);

  const r = RUBROS[active];

  return (
    <div ref={ref} className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-12">
      {/* Rubros: en el celular, chips que se acomodan en renglones (todos a la vista); en pantalla grande, lista con ejemplos. */}
      <ul
        className="flex flex-wrap gap-2 lg:flex-col lg:gap-1.5"
        aria-label="Rubros"
      >
        {RUBROS.map(({ icon: Icon, label, examples }, i) => {
          const on = i === active;
          return (
            <li key={label} className="lg:w-full">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setActive(i);
                  setAuto(false);
                }}
                className={cn(
                  "group flex w-full items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-left transition-colors lg:gap-3 lg:rounded-xl lg:px-4 lg:py-3",
                  on
                    ? "border-primary/40 bg-card shadow-[var(--card-shadow)]"
                    : "border-border bg-card/60 hover:bg-card lg:border-transparent lg:bg-transparent lg:hover:bg-card/70",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full transition-colors lg:size-10 lg:rounded-xl",
                    on ? "bg-primary text-primary-foreground" : "bg-primary-soft text-primary",
                  )}
                >
                  <Icon className="size-3.5 lg:size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={cn("block text-sm font-medium whitespace-nowrap lg:text-base", on ? "text-foreground" : "text-secondary-foreground")}>
                    {label}
                  </span>
                  <span className="hidden text-sm text-muted-foreground lg:block">{examples}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Su página de reservas */}
      <div className="panel-muestra rounded-3xl p-4 ring-1 ring-primary/10 sm:p-8" aria-hidden="true">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
            transition={{ duration: 0.4, ease: EASE }}
            className="overflow-hidden rounded-2xl bg-background shadow-[0_24px_60px_-30px_var(--shadow-strong)] ring-1 ring-border"
          >
            <p className="truncate border-b bg-card px-4 py-2 text-center text-xs text-muted-foreground">
              turno-py.com/<span className="text-foreground">{r.business.link}</span>
            </p>
            <div className="flex items-center gap-3 border-b bg-card px-4 py-4 sm:px-5">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft font-heading text-lg font-semibold text-primary ring-1 ring-border">
                {r.business.initial}
              </span>
              <div className="min-w-0">
                <p className="truncate font-heading text-lg leading-tight font-semibold">{r.business.name}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                  {r.business.category}
                  <span className="text-faint">·</span>
                  <span className="size-1.5 rounded-full bg-success" />
                  <span className="font-medium text-success">Abierto ahora</span>
                </p>
              </div>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs font-medium text-muted-foreground">Paso 1 de 3</p>
              <p className="font-heading text-base font-semibold tracking-tight">¿Qué te vas a hacer?</p>
              <div className="mt-3 flex flex-col gap-2">
                {r.services.map((s, i) => (
                  <div
                    key={s.name}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border bg-card px-3.5 py-3",
                      i === 0 ? "border-primary bg-primary-soft/50 ring-1 ring-primary" : "border-border",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{s.name}</span>
                      <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="size-3" /> {s.minutes}
                      </span>
                    </span>
                    <span className="shrink-0 text-right leading-tight">
                      {s.from && <span className="block text-[10px] text-muted-foreground">desde</span>}
                      <span className="text-sm font-semibold tabular">{s.price}</span>
                    </span>
                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-full border",
                        i === 0 ? "border-primary bg-primary text-primary-foreground" : "border-line-strong",
                      )}
                    >
                      {i === 0 && <Check className="size-2.5" strokeWidth={4} />}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
