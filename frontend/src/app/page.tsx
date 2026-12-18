import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Banknote, CalendarCheck, Check, Globe, MessageCircle, Smartphone } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { TodayPanel } from "@/components/today/today-panel";
import { DEMO_APPOINTMENTS, DEMO_HOURS, DEMO_NOW } from "@/components/today/demo-day";
import { APP_NAME, DEFAULT_TIMEZONE, SITE_URL } from "@/lib/config";
import {
  Audience,
  BeforeAfter,
  FAQ,
  Faq,
  Features,
  FinalCta,
  HowItWorks,
  PLANS,
  Pricing,
  SiteFooter,
} from "@/components/landing/sections";

// Lo que la gente busca en Google: "sistema de turnos", "agenda/agendamiento de turnos", "turnos online", "Paraguay".
const TITLE = `Sistema de turnos online y agenda para tu negocio en Paraguay · ${APP_NAME}`;
const DESCRIPTION =
  "Agendamiento de turnos online para barberías, peluquerías, consultorios y más. Tus clientes reservan solos desde tu link y les recordás por WhatsApp. Precios en guaraníes, 14 días gratis.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  // Next no combina openGraph/twitter con los del layout: se repiten siteName, locale y card.
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/", siteName: APP_NAME, locale: "es_PY", type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

/** Datos estructurados (schema.org): qué es TurnoPy, sus planes en guaraníes y las preguntas frecuentes. */
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: APP_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/icon.png`,
      areaServed: { "@type": "Country", name: "Paraguay" },
    },
    {
      "@type": "WebSite",
      name: APP_NAME,
      url: SITE_URL,
      inLanguage: "es-PY",
    },
    {
      "@type": "SoftwareApplication",
      name: APP_NAME,
      url: SITE_URL,
      description: DESCRIPTION,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web, Android, iOS",
      inLanguage: "es-PY",
      offers: PLANS.filter((p) => /\d/.test(p.price)).map((p) => ({
        "@type": "Offer",
        name: `Plan ${p.name}`,
        price: p.price.replace(/\D/g, ""),
        priceCurrency: "PYG",
      })),
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

const HIGHLIGHTS = ["14 días gratis, sin tarjeta", "Listo en 2 minutos", "Sin instalar nada"];

const TRUST = [
  { icon: Banknote, text: "Precios en guaraníes" },
  { icon: CalendarCheck, text: "Feriados de Paraguay cargados" },
  { icon: MessageCircle, text: "Recordatorios por WhatsApp" },
  { icon: Smartphone, text: "Se instala como una app" },
];

/** Página de inicio pública: presenta TurnoPy y lleva a crear cuenta o ingresar. */
export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        // "<" escapado: el texto no puede cerrar el <script> (recomendación de Next.js).
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }}
      />
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <TrustStrip />
        <Audience />
        <BeforeAfter />
        <HowItWorks />
        <Features />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label="TurnoPy, inicio" className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Brand subtitle={null} />
        </Link>
        <nav className="flex items-center gap-1.5 sm:gap-2">
          <div className="mr-2 hidden items-center gap-5 text-sm text-muted-foreground md:flex">
            <a href="#funciones" className="hover:text-foreground">
              Funciones
            </a>
            <a href="#precios" className="hover:text-foreground">
              Precios
            </a>
            <a href="#preguntas" className="hover:text-foreground">
              Preguntas
            </a>
          </div>
          <Button render={<Link href="/login" />} nativeButton={false} variant="ghost">
            Ingresar
          </Button>
          <Button render={<Link href="/registro?plan=prueba" />} nativeButton={false}>
            Probá gratis
          </Button>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="glow-marca relative overflow-hidden border-b">
      <div className="puntos-marca pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-12 pb-16 sm:px-8 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pt-24 lg:pb-24">
        <div className="flex flex-col items-start">
          {/* El H1 (lo que más pesa para Google) lleva lo que se busca; la frase grande es el lema. */}
          <h1 className="inline-flex items-center gap-2 rounded-full border bg-card/60 px-3 py-1 font-sans text-xs font-normal text-secondary-foreground backdrop-blur-sm">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
            Sistema de turnos online en Paraguay
          </h1>

          <p className="mt-5 font-heading text-[42px] leading-[1.02] font-bold tracking-tight sm:text-6xl">
            Tu agenda,
            <br />
            <span className="text-primary">siempre en orden.</span>
          </p>

          <p className="mt-5 max-w-lg text-base text-muted-foreground sm:text-lg">
            Agenda de turnos online para cualquier negocio: tus clientes reservan solos desde tu link, vos ves el
            día de un vistazo y les mandás el recordatorio por WhatsApp con un toque.
          </p>

          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button
              render={<Link href="/registro?plan=prueba" />}
              nativeButton={false}
              size="lg"
              className="h-12 px-6 text-[15px]"
            >
              Probá gratis 14 días <ArrowRight data-icon="inline-end" />
            </Button>
            <Button
              render={<Link href="/login" />}
              nativeButton={false}
              size="lg"
              variant="outline"
              className="h-12 bg-card/40 px-6 text-[15px] backdrop-blur-sm"
            >
              Ya tengo cuenta
            </Button>
          </div>

          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {HIGHLIGHTS.map((text) => (
              <li key={text} className="flex items-center gap-1.5">
                <Check className="size-4 text-primary" strokeWidth={2.5} aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>

        {/* Muestra del panel: lo mismo que ven al entrar. */}
        <div className="relative lg:pl-4" aria-label="Ejemplo del panel de TurnoPy">
          <TodayPanel
            demo={{ nowMinutes: DEMO_NOW }}
            appointments={DEMO_APPOINTMENTS}
            dateLabel="viernes"
            timeZone={DEFAULT_TIMEZONE}
            hours={DEMO_HOURS}
            className="bg-card/80 pb-10 shadow-[0_32px_80px_-32px_var(--shadow-strong)] backdrop-blur-sm"
          />
          <ConfirmedToast />
          <OnlineBookingToast />
        </div>
      </div>
    </section>
  );
}

/** Franja de datos concretos del producto, debajo de la portada. */
function TrustStrip() {
  return (
    <section aria-label="Lo que ya trae TurnoPy" className="border-b bg-card">
      <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-4 px-5 py-6 text-sm sm:px-8 lg:grid-cols-4">
        {TRUST.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-2.5 font-medium text-secondary-foreground">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            {text}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Aviso flotante de ejemplo: un cliente que confirmó desde su link "Mi turno". */
function ConfirmedToast() {
  return (
    <div
      aria-hidden="true"
      className="absolute -top-5 right-3 flex items-center gap-2.5 rounded-xl border bg-popover/95 py-2 pr-3.5 pl-2 shadow-[0_16px_40px_-16px_var(--shadow-strong)] backdrop-blur-md sm:-right-4"
    >
      <span className="flex size-7 items-center justify-center rounded-full bg-success-soft text-success">
        <Check className="size-4" strokeWidth={2.5} />
      </span>
      <p className="text-sm font-medium">Diego confirmó su turno</p>
    </div>
  );
}

/** Aviso flotante de ejemplo: una reserva que entró sola por el link. */
function OnlineBookingToast() {
  return (
    <div
      aria-hidden="true"
      className="absolute -bottom-6 left-4 flex items-center gap-3 rounded-xl border bg-popover/95 py-2.5 pr-4 pl-2.5 shadow-[0_16px_40px_-16px_var(--shadow-strong)] backdrop-blur-md sm:-left-6 lg:-left-2"
    >
      <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
        <Globe className="size-4" />
      </span>
      <div className="text-sm leading-tight">
        <p className="font-medium">Nueva reserva online</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Carlos Duarte · Barba · <span className="font-mono tabular">sáb 10:30</span>
        </p>
      </div>
    </div>
  );
}
