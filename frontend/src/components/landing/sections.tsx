import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CalendarDays,
  CalendarX2,
  Check,
  Clock,
  Copy,
  Globe,
  Link2,
  MessageCircle,
  Paintbrush,
  Radio,
  Shapes,
  Smartphone,
  Sparkles,
  Stethoscope,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SUPPORT_WHATSAPP } from "@/lib/config";
import { BASIC_MONTHLY_LIMIT } from "@/lib/plans";
import { DEFAULT_TEMPLATES, turnLinkLine, whatsAppLink } from "@/lib/whatsapp";

/* Secciones de la página de inicio (debajo de la portada). Muestras hechas con los textos reales de la app. */

const contactLink = (text: string) => whatsAppLink(SUPPORT_WHATSAPP, text)!;

/** Título de sección: a la izquierda, con una bajada corta. */
function SectionTitle({ id, title, detail }: { id?: string; title: string; detail?: string }) {
  return (
    <div className="max-w-2xl">
      <h2 id={id} className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
        {title}
      </h2>
      {detail && <p className="mt-3 text-base text-muted-foreground sm:text-lg">{detail}</p>}
    </div>
  );
}

// -----------------------------------------------------------------------------
// Para quién
// -----------------------------------------------------------------------------

const AUDIENCE: { icon: LucideIcon; label: string; examples: string }[] = [
  { icon: Sparkles, label: "Belleza y estética", examples: "Peluquería, barbería, uñas" },
  { icon: Stethoscope, label: "Salud", examples: "Odontología, kinesiología, nutrición" },
  { icon: Briefcase, label: "Profesionales", examples: "Psicólogo, abogado, contador" },
  { icon: Paintbrush, label: "Tatuajes y arte", examples: "Tatuajes, piercing, maquillaje" },
  { icon: Shapes, label: "Otros negocios", examples: "Cualquiera que trabaje con turnos" },
];

export function Audience() {
  return (
    <section aria-labelledby="para-quien" className="border-b bg-card">
      <div className="aparece mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <SectionTitle
          id="para-quien"
          title="Para cualquier negocio que trabaja con turnos"
          detail="Barberías, peluquerías, consultorios, estudios y más: si tus clientes te piden un horario por WhatsApp, TurnoPy te ordena el día."
        />
        <ul className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-border ring-1 ring-border lg:grid-cols-5">
          {AUDIENCE.map(({ icon: Icon, label, examples }) => (
            // 5 rubros: en 2 columnas, el último ocupa la fila entera (sin hueco gris).
            <li key={label} className="flex flex-col gap-3 bg-card p-5 last:col-span-2 lg:last:col-span-1">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-medium">{label}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{examples}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Antes / Con TurnoPy
// -----------------------------------------------------------------------------

const CHAT: { text: string; mine?: boolean }[] = [
  { text: "Hola, ¿tenés lugar mañana?" },
  { text: "Mañana a las 10 tengo", mine: true },
  { text: "Uh, ¿y más tarde?" },
  { text: "A las 17", mine: true },
  { text: "Dale, después te confirmo 👍" },
];

const PAINS = ["Horas respondiendo mensajes", "Turnos anotados en un cuaderno", "Clientes que no vienen y no avisan"];

const DAY: { time: string; when: string; name: string; service: string; status: "confirmed" | "pending" | "online" }[] = [
  { time: "14:30", when: "en 20 min", name: "Diego Benítez", service: "Corte + barba", status: "confirmed" },
  { time: "15:45", when: "en 1 h 35", name: "Daniela Ríos", service: "Manicura", status: "confirmed" },
  { time: "16:30", when: "en 2 h 20", name: "Lucas Benítez", service: "Corte", status: "online" },
  { time: "17:00", when: "en 2 h 50", name: "Carlos Duarte", service: "Barba", status: "pending" },
];

const DAY_CHIP = {
  confirmed: { label: "Confirmado", className: "bg-success-soft text-success" },
  pending: { label: "Por confirmar", className: "bg-primary-soft text-primary" },
  online: { label: "Reserva online", className: "bg-primary-soft text-primary" },
};

const GAINS = ["Reservan solos desde tu link", "El día ordenado en tu panel", "Confirman o cancelan sin escribirte"];

export function BeforeAfter() {
  return (
    <section aria-labelledby="antes-despues" className="border-b">
      <div className="aparece mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <SectionTitle
          id="antes-despues"
          title="Del ida y vuelta por WhatsApp a una agenda ordenada"
          detail="Lo mismo de siempre, pero sin perder tiempo ni turnos."
        />
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {/* Antes */}
          <div className="flex flex-col rounded-3xl bg-card p-6 ring-1 ring-border sm:p-8">
            <p className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Sin TurnoPy</p>
            <div className="mt-5 flex flex-col gap-2 rounded-2xl bg-inset p-4" aria-hidden="true">
              {CHAT.map((m) => (
                <span
                  key={m.text}
                  className={cn(
                    "max-w-[80%] rounded-xl px-3 py-1.5 text-sm shadow-sm",
                    m.mine ? "ml-auto rounded-tr-sm bg-[#d9fdd3] text-[#111b21]" : "mr-auto rounded-tl-sm bg-card",
                  )}
                >
                  {m.text}
                </span>
              ))}
              <span className="mt-1 self-center rounded-full bg-warning-soft px-3 py-1 text-xs font-medium text-warning">
                Nunca confirmó · el turno quedó vacío
              </span>
            </div>
            <ul className="mt-6 flex flex-col gap-2.5">
              {PAINS.map((t) => (
                <li key={t} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-inset">
                    <X className="size-3" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Con TurnoPy */}
          <div className="flex flex-col rounded-3xl bg-card p-6 shadow-[0_24px_60px_-28px_var(--shadow-strong)] ring-2 ring-primary sm:p-8">
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">Con TurnoPy</p>
            {/* Muestra con el mismo estilo que la tarjeta "Hoy" del panel. */}
            <div className="mt-5 overflow-hidden rounded-2xl bg-card ring-1 ring-border" aria-hidden="true">
              <div className="flex items-center justify-between gap-3 px-4 pt-3">
                <p className="text-sm">
                  <span className="font-semibold">Hoy</span> <span className="text-muted-foreground">· viernes</span>
                </p>
                <span className="rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success">● Abierto ahora</span>
              </div>
              <div className="mt-2 flex justify-center gap-6 border-b px-4 text-xs">
                <span className="py-2 text-muted-foreground">En curso</span>
                <span className="border-b-2 border-primary py-2 font-medium">
                  Próximos <span className="ml-0.5 rounded-full bg-primary-soft px-1.5 text-[10px] text-primary">4</span>
                </span>
                <span className="py-2 text-muted-foreground">Atendidos</span>
              </div>
              <ul className="divide-y">
                {DAY.map((a) => (
                  <li key={a.time} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5">
                    <span className="leading-tight">
                      <span className="block text-sm font-semibold tabular-nums">{a.time}</span>
                      <span className={cn("block text-[11px]", a.when === "en 20 min" ? "text-primary" : "text-muted-foreground")}>
                        {a.when}
                      </span>
                    </span>
                    <span className="min-w-0 leading-tight">
                      <span className="block truncate text-sm font-semibold">{a.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{a.service}</span>
                    </span>
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", DAY_CHIP[a.status].className)}>
                      {DAY_CHIP[a.status].label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <ul className="mt-6 flex flex-col gap-2.5">
              {GAINS.map((t) => (
                <li key={t} className="flex items-center gap-2.5 text-sm font-medium">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Cómo funciona (es una secuencia: va numerado)
// -----------------------------------------------------------------------------

/** Muestra del paso 1: la lista de servicios. */
function StepServices() {
  const services = [
    { name: "Corte de cabello", meta: "30 min · Gs. 50.000" },
    { name: "Barba", meta: "30 min · Gs. 40.000" },
    { name: "Corte y barba", meta: "45 min · Gs. 70.000" },
  ];
  return (
    <ul className="flex flex-col gap-1.5">
      {services.map((sv) => (
        <li key={sv.name} className="flex items-center justify-between gap-2 rounded-lg bg-card px-3 py-2 ring-1 ring-border">
          <span className="truncate text-sm font-medium">{sv.name}</span>
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{sv.meta}</span>
        </li>
      ))}
    </ul>
  );
}

/** Muestra del paso 2: el link para compartir, recién copiado. */
function StepLink() {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 rounded-lg bg-card px-3 py-2.5 ring-1 ring-border">
        <Link2 className="size-4 shrink-0 text-primary" />
        <span className="truncate text-sm font-medium">turno-py.com/barberia-el-centro</span>
      </div>
      <span className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-medium text-primary-foreground">
        <Copy className="size-4" /> ¡Link copiado!
      </span>
    </div>
  );
}

/** Muestra del paso 3: una reserva que entró sola. */
function StepBooked() {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-3 rounded-lg bg-card px-3 py-2.5 ring-1 ring-border">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Globe className="size-4" />
        </span>
        <div className="min-w-0 text-sm leading-tight">
          <p className="font-medium">Nueva reserva online</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            Lucas Benítez · Corte · <span className="tabular-nums">mar 10:30</span>
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-lg bg-card/60 px-3 py-2.5 ring-1 ring-border">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success">
          <Check className="size-4" strokeWidth={2.5} />
        </span>
        <p className="text-sm font-medium">Martín confirmó su turno</p>
      </div>
    </div>
  );
}

const STEPS = [
  {
    title: "Cargás tus servicios y horarios",
    detail: "Qué ofrecés, cuánto dura, cuánto cuesta y cuándo atendés. Los feriados de Paraguay ya vienen cargados.",
    sample: <StepServices />,
  },
  {
    title: "Compartís tu link",
    detail: "Lo pegás en tu WhatsApp, tu Instagram o donde quieras. Es tu página de reservas, con tu nombre.",
    sample: <StepLink />,
  },
  {
    title: "Tus clientes reservan solos",
    detail: "Eligen servicio, día y hora libre. Vos lo ves al instante y le mandás el recordatorio con un toque.",
    sample: <StepBooked />,
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="como-funciona" className="border-b">
      <div className="aparece mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <SectionTitle
          id="como-funciona"
          title="Empezás a recibir reservas en minutos"
          detail="Así funciona el agendamiento de turnos online con TurnoPy."
        />
        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground tabular-nums">
                  {i + 1}
                </span>
                {i < STEPS.length - 1 && <span className="hidden h-px flex-1 bg-line-strong md:block" aria-hidden="true" />}
              </div>
              <h3 className="text-lg font-semibold tracking-tight">{s.title}</h3>
              <p className="text-sm text-muted-foreground sm:text-base">{s.detail}</p>
              <div className="panel-muestra mt-2 rounded-2xl p-4 ring-1 ring-primary/10" aria-hidden="true">
                {s.sample}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Funciones: tres principales con su muestra, y el resto en una grilla
// -----------------------------------------------------------------------------

/** Muestra de la página de reservas del cliente. */
function BookingSample() {
  const slots = ["08:00", "08:30", "09:00", "10:30", "11:00", "14:00", "15:30", "16:00"];
  return (
    <div className="rounded-2xl bg-card p-5 shadow-[var(--card-shadow)] ring-1 ring-border" aria-hidden="true">
      <p className="text-xs text-muted-foreground">turno-py.com/barberia-el-centro</p>
      <p className="mt-1 font-semibold">Barbería El Centro</p>
      <div className="mt-4 flex items-center justify-between rounded-xl bg-primary-soft px-3 py-2.5 ring-1 ring-primary/30">
        <span className="text-sm font-medium">Corte y barba</span>
        <span className="text-xs text-muted-foreground tabular-nums">45 min · Gs. 70.000</span>
      </div>
      <div className="mt-4 flex gap-1.5">
        {["Lun 14", "Mar 15", "Mié 16", "Jue 17"].map((d, i) => (
          <span
            key={d}
            className={cn(
              "flex-1 rounded-lg py-2 text-center text-xs",
              i === 1 ? "bg-primary font-medium text-primary-foreground" : "bg-inset text-muted-foreground",
            )}
          >
            {d}
          </span>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {slots.map((t) => (
          <span
            key={t}
            className={cn(
              "rounded-lg py-1.5 text-center text-xs font-medium tabular-nums ring-1",
              t === "10:30" ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-border",
            )}
          >
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Muestra del recordatorio por WhatsApp (el texto que usa la app). */
function ReminderSample() {
  const text = DEFAULT_TEMPLATES.reminder
    .replace("{nombre}", "Carlos")
    .replace("{servicio}", "Barba")
    .replace("{dia}", "mañana")
    .replace("{hora}", "10:30")
    .replace("{negocio}", "Barbería El Centro");
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-[#e9efe6] p-5 ring-1 ring-border" aria-hidden="true">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-full bg-raised text-xs font-semibold text-muted-foreground">
          CD
        </span>
        <span className="text-sm font-medium">Carlos Duarte</span>
      </div>
      <div className="ml-auto max-w-[85%] rounded-xl rounded-tr-sm bg-[#d9fdd3] px-3 py-2 text-sm text-[#111b21] shadow-sm">
        {text}
        <span className="mt-2 block text-[#3b4a54]">{turnLinkLine("turno-py.com/t/…")}</span>
        <span className="mt-1 block text-right text-[10px] text-[#667781]">18:02 ✓✓</span>
      </div>
      <div className="max-w-[60%] rounded-xl rounded-tl-sm bg-card px-3 py-2 text-sm text-[#111b21] shadow-sm">
        ¡Gracias! Ahí estoy 👍
        <span className="mt-1 block text-right text-[10px] text-[#667781]">18:05</span>
      </div>
    </div>
  );
}

/** Muestra de "Mi turno": lo que ve el cliente en su link. */
function ManageSample() {
  return (
    <div className="rounded-2xl bg-card p-5 shadow-[var(--card-shadow)] ring-1 ring-border" aria-hidden="true">
      <p className="text-xs text-muted-foreground">Tu turno en Barbería El Centro</p>
      <p className="mt-1 text-lg font-semibold">Martes 15 · 10:30</p>
      <p className="text-sm text-muted-foreground">Barba · 30 min</p>
      <span className="mt-3 inline-flex rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
        Por confirmar
      </span>
      <div className="mt-4 flex flex-col gap-2">
        <span className="flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-medium text-primary-foreground">
          <Check className="size-4" /> Confirmo que voy
        </span>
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

/** Muestra de la ficha del cliente: "Para tener en cuenta" y qué se hizo en cada visita (Profesional). */
function ClientRecordSample() {
  const visits = [
    { day: "8", weekday: "mar", service: "Limpieza", note: "Limpieza completa. Volver en 6 meses para control." },
    { day: "12", weekday: "jue", service: "Consulta", note: "Dolor en una muela de abajo. Se pidió radiografía." },
  ];
  return (
    <div className="overflow-hidden rounded-2xl bg-card shadow-[var(--card-shadow)] ring-1 ring-border" aria-hidden="true">
      <div className="px-5 pt-4 pb-3">
        <p className="text-lg font-semibold">Sofía Ramírez</p>
        <p className="text-xs text-muted-foreground tabular-nums">0981 900 003 · 6 visitas · última 8 dic</p>
      </div>
      <div className="border-y bg-inset/50 px-5 py-2.5">
        <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">Para tener en cuenta</p>
        <p className="text-sm">Alérgica a la penicilina. Prefiere la tarde.</p>
      </div>
      <ol className="flex flex-col gap-3 px-5 py-4">
        {visits.map((v, i) => (
          <li key={v.day} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3">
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
          </li>
        ))}
      </ol>
    </div>
  );
}

const MAIN_FEATURES = [
  {
    title: "Tus clientes reservan solos, a cualquier hora",
    detail:
      "Tu página muestra solo los horarios libres, respetando tus pausas, feriados y días libres. Nada de ir y venir por WhatsApp para encontrar un hueco.",
    sample: <BookingSample />,
  },
  {
    title: "El recordatorio, listo para mandar",
    detail:
      "Tocás “Enviar recordatorio” y se abre WhatsApp con el mensaje escrito: nombre, servicio, día y hora. Lo mandás desde tu número, como siempre.",
    sample: <ReminderSample />,
  },
  {
    title: "Confirman, cambian o cancelan sin escribirte",
    detail:
      "Cada cliente recibe su link “Mi turno”. Si no puede ir, elige otro horario o cancela, y vos lo ves al instante en tu panel. El lugar queda libre para otro.",
    sample: <ManageSample />,
  },
  {
    title: "La ficha de cada cliente, con lo que se hizo en cada visita",
    detail:
      "Al finalizar la cita anotás qué se hizo, y queda en su historial. La próxima vez que venga lo ves de un vistazo, junto con lo que hay que tener en cuenta: preferencias, alergias, cómo ubicarlo. Ideal para consultorios. Plan Profesional.",
    sample: <ClientRecordSample />,
  },
];

const MORE_FEATURES: { icon: LucideIcon; title: string; detail: string }[] = [
  { icon: CalendarDays, title: "Agenda por día y semana", detail: "Cada turno con su estado: por confirmar, confirmado, en curso." },
  { icon: Radio, title: "Panel en vivo", detail: "Las reservas nuevas aparecen solas, sin recargar." },
  { icon: Users, title: "Tus clientes ordenados", detail: "Se agregan solos. WhatsApp y nuevo turno a un toque desde la lista." },
  { icon: Clock, title: "Horarios a tu medida", detail: "Pausa del mediodía, días libres y feriados de Paraguay." },
  { icon: BarChart3, title: "Cobros e ingresos", detail: "Cobrás al finalizar la cita y ves cuánto ganaste por día, semana y mes. Plan Profesional." },
  { icon: Smartphone, title: "En el celular o la compu", detail: "Se instala como una app. Tus clientes no instalan nada." },
];

export function Features() {
  return (
    <section id="funciones" aria-labelledby="funciones-titulo" className="scroll-mt-20 border-b bg-card">
      <div className="aparece mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <SectionTitle
          id="funciones-titulo"
          title="Menos mensajes, menos turnos perdidos"
          detail="Lo que hace TurnoPy mientras vos atendés."
        />
        <div className="mt-12 flex flex-col gap-16 lg:gap-20">
          {MAIN_FEATURES.map((f, i) => (
            <div key={f.title} className="aparece grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
              <div className={cn("max-w-md", i % 2 === 1 && "lg:order-2 lg:justify-self-end")}>
                <h3 className="text-2xl leading-snug font-semibold tracking-tight">{f.title}</h3>
                <p className="mt-3 text-base text-muted-foreground">{f.detail}</p>
              </div>
              <div
                className={cn(
                  "panel-muestra w-full max-w-lg justify-self-center rounded-3xl p-5 ring-1 ring-primary/10 sm:p-8 lg:justify-self-start",
                  i % 2 === 1 && "lg:order-1",
                )}
              >
                {f.sample}
              </div>
            </div>
          ))}
        </div>

        <h3 className="mt-20 text-xl font-semibold tracking-tight">Y además</h3>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MORE_FEATURES.map(({ icon: Icon, title, detail }) => (
            <li
              key={title}
              className="flex flex-col gap-3 rounded-2xl bg-background/60 p-5 ring-1 ring-border transition-all hover:-translate-y-0.5 hover:bg-card hover:shadow-[0_16px_40px_-24px_var(--shadow-strong)] hover:ring-primary/30 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-medium">{title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Precios
// -----------------------------------------------------------------------------

type PlanCard = {
  name: string;
  price: string;
  per?: string;
  pitch: string;
  features: string[];
  cta: { label: string; href: string; external?: boolean };
  highlight?: boolean;
};

export const PLANS: PlanCard[] = [
  {
    name: "Básico",
    price: "Gs. 89.000",
    per: "por mes",
    pitch: "Tu agenda y tus reservas online, ordenadas.",
    features: [
      "Agenda por día y por semana",
      "Página de reservas con tu link",
      "“Mi turno”: el cliente confirma, cambia o cancela",
      "Recordatorios por WhatsApp a un toque",
      "Lista de clientes con WhatsApp y nuevo turno a un toque",
      `Hasta ${BASIC_MONTHLY_LIMIT} turnos por mes`,
    ],
    cta: { label: "Elegir Básico", href: "/registro?plan=basico" },
  },
  {
    name: "Profesional",
    price: "Gs. 159.000",
    per: "por mes",
    pitch: "Conocé a tus clientes y sabé cuánto ganás.",
    features: [
      "Todo lo del Básico",
      "Turnos sin límite",
      "Cobros al finalizar e Ingresos por día, semana y mes",
      "Ficha de cada cliente: historial y qué se hizo en cada visita",
      "Recordatorio personalizado",
      "Soporte prioritario por WhatsApp",
    ],
    cta: { label: "Elegir Profesional", href: "/registro?plan=profesional" },
    highlight: true,
  },
  {
    name: "Empresa",
    price: "A consultar",
    pitch: "Para varias sucursales o equipos grandes.",
    features: ["Todo lo del Profesional", "Precio y condiciones a medida", "Te ayudamos a cargar todo", "Soporte dedicado"],
    cta: {
      label: "Escribinos",
      href: contactLink("Hola, quiero consultar por el plan Empresa de TurnoPy."),
      external: true,
    },
  },
];

export function Pricing() {
  return (
    <section id="precios" aria-labelledby="precios-titulo" className="scroll-mt-20 border-b">
      <div className="aparece mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <SectionTitle
          id="precios-titulo"
          title="Precios claros, en guaraníes"
          detail="Empezás con 14 días gratis, sin tarjeta. Después pagás mes a mes por transferencia bancaria."
        />
        <div className="mt-10 grid gap-5 lg:grid-cols-3 lg:items-stretch">
          {PLANS.map((p) => (
            <div
              key={p.name}
              className={cn(
                "relative flex flex-col rounded-2xl bg-card p-6 ring-1 sm:p-7",
                p.highlight ? "shadow-[0_24px_60px_-28px_var(--shadow-strong)] ring-2 ring-primary" : "ring-border",
              )}
            >
              {p.highlight && (
                <span className="absolute -top-3 left-6 rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
                  El más elegido
                </span>
              )}
              <h3 className="text-lg font-semibold">{p.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{p.pitch}</p>
              <p className="mt-5 flex items-baseline gap-1.5">
                <span className="text-3xl font-semibold tracking-tight">{p.price}</span>
                {p.per && <span className="text-sm text-muted-foreground">{p.per}</span>}
              </p>
              <ul className="mt-6 flex flex-1 flex-col gap-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                render={
                  p.cta.external ? (
                    <a href={p.cta.href} target="_blank" rel="noopener noreferrer" />
                  ) : (
                    <Link href={p.cta.href} />
                  )
                }
                nativeButton={false}
                size="lg"
                variant={p.highlight ? "default" : "outline"}
                className="mt-7 h-11 w-full"
              >
                {p.cta.external && <MessageCircle />} {p.cta.label}
              </Button>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Creás tu cuenta, cargás tu negocio y elegís tu plan. Si elegís uno pago, lo usás mientras confirmamos tu
          transferencia. ¿Empezaste con Básico? Pasás a Profesional cuando quieras.
        </p>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Preguntas frecuentes
// -----------------------------------------------------------------------------

export const FAQ = [
  {
    q: "¿Qué es un sistema de turnos online?",
    a: "Es una agenda en internet donde tus clientes eligen el servicio, el día y el horario libre, y reservan solos, sin escribirte. TurnoPy además te muestra el día ordenado, te avisa de cada reserva y te ayuda a mandar el recordatorio por WhatsApp.",
  },
  {
    q: "¿Cuánto cuesta y hay prueba gratis?",
    a: "Probás TurnoPy gratis 14 días, sin tarjeta. Después, el plan Básico cuesta Gs. 89.000 por mes y el Profesional Gs. 159.000 por mes.",
  },
  {
    q: "¿Mis clientes tienen que instalar algo?",
    a: "No. Reservan desde tu link en el navegador del celular, y reciben su link “Mi turno” para confirmar, cambiar o cancelar. No necesitan cuenta ni contraseña.",
  },
  {
    q: "¿Tengo que usar las reservas online?",
    a: "No. Podés pausarlas cuando quieras en Configuración y cargar vos los turnos. Muchos consultorios lo usan solo como agenda.",
  },
  {
    q: "¿Cómo pago?",
    a: "Por transferencia bancaria, mes a mes. Al elegir tu plan nos escribís por WhatsApp, te pasamos los datos y lo activamos apenas recibimos la transferencia. Mientras tanto ya usás TurnoPy.",
  },
  {
    q: "¿Puedo cambiar de plan?",
    a: "Sí. Elegís el otro plan desde tu panel y lo activamos al confirmar el pago. Al pasar a Profesional, los cobros e ingresos se registran desde ese día.",
  },
  {
    q: `¿Qué pasa si llego a ${BASIC_MONTHLY_LIMIT} turnos en el mes con el Básico?`,
    a: "Te avisamos antes de llegar. Al llegar, se pausan las reservas online hasta el mes siguiente; los turnos que cargás vos siguen funcionando. Con Profesional no hay límite.",
  },
  {
    q: "¿Puedo anotar qué se hizo en cada visita?",
    a: "Sí, con el plan Profesional. Al finalizar la cita anotás qué se hizo (por ejemplo, el tratamiento o lo que hay que controlar) y queda en la ficha del cliente, visita por visita. Esas notas las ve solo tu equipo: no salen en los mensajes ni en la página de reservas.",
  },
  {
    q: "¿Funciona en el celular?",
    a: "Sí, está pensado para usarse en el celular entre un cliente y otro. También anda en la compu, y la podés instalar como una app.",
  },
  {
    q: "¿Quién ve mis datos?",
    a: "Solo vos y la gente de tu negocio. Cada negocio ve únicamente sus turnos, sus clientes y sus notas.",
  },
];

export function Faq() {
  return (
    <section id="preguntas" aria-labelledby="preguntas-titulo" className="scroll-mt-20 border-b bg-card">
      <div className="aparece mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-16 lg:py-24">
        <SectionTitle id="preguntas-titulo" title="Preguntas frecuentes" />
        <div className="divide-y border-y">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-4 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span
                  className="flex size-6 shrink-0 items-center justify-center rounded-full bg-inset text-muted-foreground transition-transform group-open:rotate-45 motion-reduce:transition-none"
                  aria-hidden="true"
                >
                  +
                </span>
              </summary>
              <p className="max-w-[65ch] pb-5 text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Cierre y pie
// -----------------------------------------------------------------------------

export function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-primary text-primary-foreground">
      {/* Brillos suaves sobre el azul rey. */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_90%_at_100%_0%,rgb(56_189_248/0.28)_0%,transparent_70%),radial-gradient(50%_80%_at_0%_100%,rgb(15_29_69/0.5)_0%,transparent_70%)]"
        aria-hidden="true"
      />
      <div className="aparece relative mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-16 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:py-24">
        <div className="max-w-xl">
          <h2 className="text-3xl leading-tight font-bold tracking-tight sm:text-5xl">Empezá a ordenar tu agenda hoy</h2>
          <p className="mt-3 text-base text-white/80 sm:text-lg">
            Creá tu cuenta gratis y en minutos tenés tu link para compartir. 14 días sin pagar nada.
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button
            render={<Link href="/registro?plan=prueba" />}
            nativeButton={false}
            size="lg"
            variant="outline"
            className="h-12 border-transparent bg-white px-6 text-[15px] font-semibold text-primary hover:bg-white/90 hover:text-primary"
          >
            Probá gratis 14 días <ArrowRight data-icon="inline-end" />
          </Button>
          <Button
            render={
              <a
                href={contactLink("Hola, quiero saber más sobre TurnoPy.")}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
            nativeButton={false}
            size="lg"
            variant="outline"
            className="h-12 border-white/30 bg-white/10 px-6 text-[15px] text-white hover:bg-white/20 hover:text-white"
          >
            <MessageCircle /> Hablar por WhatsApp
          </Button>
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-sm text-muted-foreground sm:px-8 md:flex-row md:items-center md:justify-between">
        <p>
          TurnoPy · Desarrollado por{" "}
          <a
            href="https://www.linkedin.com/in/ivan-paez-7a1915200"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Iván Páez
          </a>
        </p>
        <nav aria-label="Pie de página" className="flex flex-wrap gap-x-6 gap-y-2">
          <a href="#funciones" className="hover:text-foreground">
            Funciones
          </a>
          <a href="#precios" className="hover:text-foreground">
            Precios
          </a>
          <a href="#preguntas" className="hover:text-foreground">
            Preguntas
          </a>
          <a
            href={contactLink("Hola, tengo una consulta sobre TurnoPy.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-foreground"
          >
            <MessageCircle className="size-4" /> WhatsApp
          </a>
          <Link href="/login" className="inline-flex items-center gap-1.5 hover:text-foreground">
            <Link2 className="size-4" /> Ingresar
          </Link>
        </nav>
      </div>
    </footer>
  );
}

