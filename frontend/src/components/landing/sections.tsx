import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  Clock,
  Copy,
  Globe,
  Link2,
  MessageCircle,
  Radio,
  Smartphone,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChatReplay, Gains, OrderedDay, StepLine, StepReveal } from "@/components/landing/motion";
import { BookingSample, ClientRecordSample, ManageSample, ReminderSample } from "@/components/landing/feature-samples";
import { AudienceShowcase } from "@/components/landing/audience-showcase";
import { PhoneBooking } from "@/components/landing/phone-booking";
import { SUPPORT_WHATSAPP } from "@/lib/config";
import { PricingCards } from "@/components/landing/pricing-cards";
import { ANNUAL_FREE_MONTHS, BASIC_MONTHLY_LIMIT, type PaidPlan } from "@/lib/plans";
import { whatsAppLink } from "@/lib/whatsapp";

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

export function Audience() {
  return (
    <section aria-labelledby="para-quien" className="border-b">
      <div className="aparece mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <SectionTitle
          id="para-quien"
          title="Para cualquier negocio que trabaja con turnos"
          detail="Barberías, consultorios, estudios, clases y más: cada uno con su página de reservas, sus servicios y sus precios."
        />
        <AudienceShowcase />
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
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <SectionTitle
          id="antes-despues"
          title="Del ida y vuelta por WhatsApp a una agenda ordenada"
          detail="Lo mismo de siempre, pero sin perder tiempo ni turnos."
        />
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {/* Antes */}
          <div className="flex flex-col rounded-3xl bg-card p-6 ring-1 ring-border sm:p-8">
            <p className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">Sin TurnoPy</p>
            <ChatReplay messages={CHAT} ending="Nunca confirmó · el turno quedó vacío" />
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
              {/* Llegan desordenados y se acomodan solos por hora. */}
              <OrderedDay rows={DAY.map((a) => ({ ...a, chip: DAY_CHIP[a.status] }))} scrambled={[2, 0, 3, 1]} />
            </div>
            <Gains items={GAINS} />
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
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <SectionTitle
          id="como-funciona"
          title="Empezás a recibir reservas en minutos"
          detail="Así funciona el agendamiento de turnos online con TurnoPy."
        />
        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
          {STEPS.map((s, i) => (
            <StepReveal key={s.title} index={i} className="relative flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground tabular-nums">
                  {i + 1}
                </span>
                {i < STEPS.length - 1 && <StepLine index={i} />}
              </div>
              <h3 className="text-lg font-semibold tracking-tight">{s.title}</h3>
              <p className="text-sm text-muted-foreground sm:text-base">{s.detail}</p>
              <div className="panel-muestra mt-2 rounded-2xl p-4 ring-1 ring-primary/10" aria-hidden="true">
                {s.sample}
              </div>
            </StepReveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Funciones: tres principales con su muestra, y el resto en una grilla
// -----------------------------------------------------------------------------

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

        <div className="mt-20 grid gap-10 border-t pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] lg:gap-12">
          <div>
            <h3 className="text-2xl font-semibold tracking-tight">Y además</h3>
            <p className="mt-2 text-base text-muted-foreground">Lo que usás todos los días, sin configurar nada.</p>
          </div>
          <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {MORE_FEATURES.map(({ icon: Icon, title, detail }) => (
              <li key={title} className="flex flex-col gap-2">
                <Icon className="size-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                <p className="mt-1 font-semibold">{title}</p>
                <p className="text-sm leading-relaxed text-muted-foreground">{detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Precios
// -----------------------------------------------------------------------------

export type PlanCard = {
  name: string;
  /** Planes con precio fijo: el precio sale de lib/plans (mensual o anual, según el selector). */
  plan?: PaidPlan;
  /** Sin plan (Empresa): el texto del precio. */
  price?: string;
  pitch: string;
  features: string[];
  cta: { label: string; href: string; external?: boolean };
  highlight?: boolean;
};

export const PLANS: PlanCard[] = [
  {
    name: "Básico",
    plan: "basico",
    pitch: "Tu agenda en orden y reservas online.",
    features: [
      "Agenda por día y semana, con feriados",
      "Página de reservas con tu logo y mapa",
      "Reservas que se confirman solas",
      "Tus clientes cambian o cancelan solos",
      "Recordatorios por WhatsApp a un toque",
      "Aviso al instante de cada reserva nueva",
      "Lista de clientes que se arma sola",
      `Hasta ${BASIC_MONTHLY_LIMIT} reservas online por mes`,
    ],
    cta: { label: "Elegir Básico", href: "/registro?plan=basico" },
  },
  {
    name: "Profesional",
    plan: "profesional",
    pitch: "Conocé a tus clientes y sabé cuánto ganás.",
    features: [
      "Todo lo del Básico",
      "Reservas online sin límite",
      "Cobro al terminar cada turno",
      "Lo que falta cobrar, siempre a la vista",
      "Tus ingresos por día, semana y mes",
      "Tus turnos y cobros en Excel o PDF",
      "Historial de cada cliente y qué se hizo",
      "Quién vuelve seguido y quién no volvió",
      "El recordatorio escrito con tus palabras",
      "Soporte prioritario por WhatsApp",
    ],
    cta: { label: "Elegir Profesional", href: "/registro?plan=profesional" },
    highlight: true,
  },
  {
    name: "Empresa",
    price: "A consultar",
    pitch: "Un plan armado a tu medida.",
    features: [
      "Todo lo del Profesional",
      "Precio y condiciones a convenir",
      "Cargamos tus servicios y horarios",
      "Soporte dedicado por WhatsApp",
    ],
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
          detail={`Empezás con 14 días gratis, sin tarjeta. Después pagás por mes o por año (con ${ANNUAL_FREE_MONTHS} meses gratis), por transferencia bancaria.`}
        />
        <PricingCards plans={PLANS} />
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
    a: "Probás TurnoPy gratis 14 días, sin tarjeta. Después, el plan Básico cuesta Gs. 79.000 por mes y el Profesional Gs. 149.000 por mes. Si pagás el año, son Gs. 790.000 y Gs. 1.490.000: 2 meses gratis.",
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
    a: "Por transferencia bancaria, por mes o por año (el año tiene 2 meses gratis). Al elegir tu plan nos escribís por WhatsApp, te pasamos los datos y lo activamos apenas recibimos la transferencia. Mientras tanto ya usás TurnoPy.",
  },
  {
    q: "¿Puedo cambiar de plan?",
    a: "Sí. Elegís el otro plan desde tu panel y lo activamos al confirmar el pago. Al pasar a Profesional, los cobros e ingresos se registran desde ese día.",
  },
  {
    q: `¿Qué pasa si llego a ${BASIC_MONTHLY_LIMIT} reservas online en el mes con el Básico?`,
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
      <div className="aparece relative mx-auto grid max-w-6xl items-center gap-10 px-5 pt-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16 lg:pt-20">
        <div className="max-w-xl lg:pb-20">
          <h2 className="text-3xl leading-tight font-bold tracking-tight sm:text-5xl">Empezá a ordenar tu agenda hoy</h2>
          <p className="mt-3 text-base text-white/80 sm:text-lg">
            Creá tu cuenta gratis y en minutos tenés tu link para compartir. 14 días sin pagar nada.
          </p>
          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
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
        {/* Lo que va a ver tu cliente: el celular asoma desde abajo, cortado por el borde de la sección. */}
        <div className="-mb-40 h-[22rem] justify-self-center sm:-mb-36 lg:mr-8 lg:-mb-24 lg:h-auto lg:self-end">
          <PhoneBooking playing={false} className="rotate-[4deg]" />
        </div>
      </div>
    </section>
  );
}

/** Pie: marca y frase, links en columnas y, abajo de todo, quién lo hizo. */
export function SiteFooter() {
  const link = "transition-colors hover:text-foreground";
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-10 py-12 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-16 lg:py-14">
          <div className="max-w-xs">
            <Link href="/" aria-label="TurnoPy, inicio" className="inline-flex rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              <Brand subtitle={null} />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Sistema de turnos online para negocios de Paraguay. Tus clientes reservan solos y vos ves el día en orden.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-16 gap-y-8 text-sm">
            <nav aria-label="TurnoPy" className="flex flex-col gap-3">
              <p className="text-xs font-semibold tracking-wide text-foreground uppercase">TurnoPy</p>
              <a href="#funciones" className={cn(link, "text-muted-foreground")}>
                Funciones
              </a>
              <a href="#precios" className={cn(link, "text-muted-foreground")}>
                Precios
              </a>
              <a href="#preguntas" className={cn(link, "text-muted-foreground")}>
                Preguntas
              </a>
            </nav>
            <nav aria-label="Tu cuenta y contacto" className="flex flex-col gap-3">
              <p className="text-xs font-semibold tracking-wide text-foreground uppercase">Empezá</p>
              <Link href="/registro?plan=prueba" className={cn(link, "text-muted-foreground")}>
                Probá gratis
              </Link>
              <Link href="/login" className={cn(link, "text-muted-foreground")}>
                Ingresar
              </Link>
              <a
                href={contactLink("Hola, tengo una consulta sobre TurnoPy.")}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(link, "inline-flex items-center gap-1.5 text-muted-foreground")}
              >
                <MessageCircle className="size-4" /> WhatsApp
              </a>
            </nav>
          </div>
        </div>
        <div className="flex flex-col gap-1.5 border-t py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>TurnoPy · Hecho en Paraguay</p>
          <p>
            Desarrollado por{" "}
            <a
              href="https://www.linkedin.com/in/ivan-paez-7a1915200"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Iván Páez
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
