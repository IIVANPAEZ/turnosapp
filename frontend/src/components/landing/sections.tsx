import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CalendarDays,
  CalendarX2,
  Check,
  Clock,
  Link2,
  MessageCircle,
  Paintbrush,
  Radio,
  Shapes,
  Smartphone,
  Sparkles,
  Stethoscope,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SUPPORT_WHATSAPP } from "@/lib/config";
import { BASIC_MONTHLY_LIMIT } from "@/lib/plans";
import { DEFAULT_TEMPLATES, turnLinkLine, whatsAppLink } from "@/lib/whatsapp";
import { requestAccountLink } from "@/lib/account-request";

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
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <SectionTitle
          id="para-quien"
          title="Para cualquier negocio que trabaja con turnos"
          detail="Si tus clientes te piden un horario por WhatsApp, TurnoPy te ordena el día."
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
// Cómo funciona (es una secuencia: va numerado)
// -----------------------------------------------------------------------------

const STEPS = [
  {
    title: "Cargás tus servicios y horarios",
    detail: "Qué ofrecés, cuánto dura, cuánto cuesta y cuándo atendés. Los feriados de Paraguay ya vienen cargados.",
  },
  {
    title: "Compartís tu link",
    detail: "Lo pegás en tu WhatsApp, tu Instagram o donde quieras. Es tu página de reservas, con tu nombre.",
  },
  {
    title: "Tus clientes reservan solos",
    detail: "Eligen servicio, día y hora libre. Vos lo ves al instante y le mandás el recordatorio con un toque.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="como-funciona" className="border-b">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <SectionTitle id="como-funciona" title="Empezás a recibir reservas en minutos" />
        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-sm font-semibold text-primary-foreground tabular">
                  {i + 1}
                </span>
                {i < STEPS.length - 1 && <span className="hidden h-px flex-1 bg-line-strong md:block" aria-hidden="true" />}
              </div>
              <h3 className="text-lg font-semibold tracking-tight">{s.title}</h3>
              <p className="text-sm text-muted-foreground sm:text-base">{s.detail}</p>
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
      <p className="text-xs text-muted-foreground">turnopy.vercel.app/barberia-don-ivan</p>
      <p className="mt-1 font-semibold">Barbería Don Ivan</p>
      <div className="mt-4 flex items-center justify-between rounded-xl bg-primary-soft px-3 py-2.5 ring-1 ring-primary/30">
        <span className="text-sm font-medium">Corte y barba</span>
        <span className="font-mono text-xs text-muted-foreground tabular">45 min · Gs. 70.000</span>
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
              "rounded-lg py-1.5 text-center font-mono text-xs tabular ring-1",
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
    .replace("{nombre}", "Carla")
    .replace("{servicio}", "Barba")
    .replace("{dia}", "mañana")
    .replace("{hora}", "10:30")
    .replace("{negocio}", "Barbería Don Ivan");
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-[#e9efe6] p-5 ring-1 ring-border" aria-hidden="true">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-full bg-raised text-xs font-semibold text-muted-foreground">
          CD
        </span>
        <span className="text-sm font-medium">Carla Duarte</span>
      </div>
      <div className="ml-auto max-w-[85%] rounded-xl rounded-tr-sm bg-[#d9fdd3] px-3 py-2 text-sm text-[#111b21] shadow-sm">
        {text}
        <span className="mt-2 block text-[#3b4a54]">{turnLinkLine("turnopy.vercel.app/t/…")}</span>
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
      <p className="text-xs text-muted-foreground">Tu turno en Barbería Don Ivan</p>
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
];

const MORE_FEATURES: { icon: LucideIcon; title: string; detail: string }[] = [
  { icon: CalendarDays, title: "Agenda por día y semana", detail: "Cada turno con su estado: por confirmar, confirmado, en curso." },
  { icon: Radio, title: "Panel en vivo", detail: "Las reservas nuevas aparecen solas, sin recargar." },
  { icon: Users, title: "Tus clientes ordenados", detail: "Se agregan solos, con su celular, notas y turnos." },
  { icon: Clock, title: "Horarios a tu medida", detail: "Pausa del mediodía, días libres y feriados de Paraguay." },
  { icon: BarChart3, title: "Ingresos", detail: "Cuánto cobraste, en efectivo o transferencia. Plan Profesional." },
  { icon: Smartphone, title: "En el celular o la compu", detail: "Se instala como una app. Tus clientes no instalan nada." },
];

export function Features() {
  return (
    <section id="funciones" aria-labelledby="funciones-titulo" className="scroll-mt-20 border-b bg-card">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <SectionTitle
          id="funciones-titulo"
          title="Menos mensajes, menos turnos perdidos"
          detail="Lo que hace TurnoPy mientras vos atendés."
        />
        <div className="mt-12 flex flex-col gap-16 lg:gap-20">
          {MAIN_FEATURES.map((f, i) => (
            <div key={f.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
              <div className={cn("max-w-md", i % 2 === 1 && "lg:order-2 lg:justify-self-end")}>
                <h3 className="text-2xl leading-snug font-semibold tracking-tight">{f.title}</h3>
                <p className="mt-3 text-base text-muted-foreground">{f.detail}</p>
              </div>
              <div className={cn("w-full max-w-md justify-self-center lg:justify-self-start", i % 2 === 1 && "lg:order-1")}>
                {f.sample}
              </div>
            </div>
          ))}
        </div>

        <ul className="mt-20 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {MORE_FEATURES.map(({ icon: Icon, title, detail }) => (
            <li key={title} className="flex gap-3">
              <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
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

const PLANS: PlanCard[] = [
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
      "Clientes con sus turnos de hoy y próximos",
      `Hasta ${BASIC_MONTHLY_LIMIT} turnos por mes`,
    ],
    cta: { label: "Quiero el Básico", href: requestAccountLink("Básico"), external: true },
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
      "Historial completo de cada cliente",
      "Recordatorio personalizado",
      "Soporte prioritario por WhatsApp",
    ],
    cta: { label: "Quiero el Profesional", href: requestAccountLink("Profesional"), external: true },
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
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <SectionTitle
          id="precios-titulo"
          title="Precios claros, en guaraníes"
          detail="Pagás mes a mes por transferencia bancaria. Nos escribís, transferís el primer mes y te pasamos tu cuenta lista para entrar."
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
          ¿Empezaste con Básico? Pasás a Profesional cuando quieras: nos escribís y lo activamos apenas recibimos la
          transferencia.
        </p>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Preguntas frecuentes
// -----------------------------------------------------------------------------

const FAQ = [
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
    a: "Por transferencia bancaria, mes a mes. Nos escribís por WhatsApp, te pasamos los datos y, al recibir la transferencia, te mandamos tu cuenta para entrar.",
  },
  {
    q: "¿Puedo cambiar de plan?",
    a: "Sí. Escribinos por WhatsApp y lo cambiamos. Al pasar a Profesional, los cobros e ingresos se registran desde ese día.",
  },
  {
    q: `¿Qué pasa si llego a ${BASIC_MONTHLY_LIMIT} turnos en el mes con el Básico?`,
    a: "Te avisamos antes de llegar. Al llegar, se pausan las reservas online hasta el mes siguiente; los turnos que cargás vos siguen funcionando. Con Profesional no hay límite.",
  },
  {
    q: "¿Funciona en el celular?",
    a: "Sí, está pensado para usarse en el celular entre un cliente y otro. También anda en la compu, y la podés instalar como una app.",
  },
  {
    q: "¿Quién ve mis datos?",
    a: "Solo vos y la gente de tu negocio. Cada negocio ve únicamente sus turnos y sus clientes.",
  },
];

export function Faq() {
  return (
    <section id="preguntas" aria-labelledby="preguntas-titulo" className="scroll-mt-20 border-b bg-card">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-16 lg:py-24">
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
    <section className="glow-marca border-b">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-16 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:py-20">
        <div className="max-w-xl">
          <h2 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
            Empezá a ordenar tu agenda hoy
          </h2>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg">
            Escribinos, te pasamos tu cuenta y en minutos tenés tu link para compartir.
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button render={<Link href="/registro" />} nativeButton={false} size="lg" className="h-12 px-6 text-[15px]">
            Quiero mi cuenta <ArrowRight data-icon="inline-end" />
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
            className="h-12 bg-card/60 px-6 text-[15px]"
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

