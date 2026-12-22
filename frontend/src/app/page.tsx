import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Banknote, CalendarCheck, Check, MessageCircle, Smartphone } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { HeroDemo } from "@/components/landing/hero-demo";
import { HeroGroup, HeroItem, HeroPanel, LandingMotion } from "@/components/landing/motion";
import { APP_NAME, SITE_URL } from "@/lib/config";
import { BILLINGS, planPrice } from "@/lib/plans";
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
      offers: PLANS.flatMap((p) =>
        p.plan
          ? BILLINGS.map((billing) => ({
              "@type": "Offer",
              name: `Plan ${p.name}${billing === "anual" ? " anual" : ""}`,
              price: String(planPrice(p.plan!, billing)),
              priceCurrency: "PYG",
            }))
          : [],
      ),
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
  { icon: CalendarCheck, text: "Feriados ya cargados" },
  { icon: MessageCircle, text: "Recordatorios por WhatsApp" },
  { icon: Smartphone, text: "Se instala como app" },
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
        <LandingMotion>
          <Hero />
          <TrustStrip />
          <Audience />
          <BeforeAfter />
          <HowItWorks />
          <Features />
          <Pricing />
          <Faq />
          <FinalCta />
        </LandingMotion>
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
          {/* En celulares muy angostos (320 px) no entran los dos: Ingresar sigue en el pie. */}
          <Button render={<Link href="/login" />} nativeButton={false} variant="ghost" className="max-[359px]:hidden">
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
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pt-10 pb-14 sm:px-8 sm:pt-16 lg:grid-cols-[1fr_1.15fr] lg:gap-12 lg:pt-24 lg:pb-24">
        <HeroGroup className="flex flex-col items-start">
          {/* El H1 (lo que más pesa para Google) lleva lo que se busca; la frase grande es el lema. */}
          <HeroItem>
            <h1 className="inline-flex items-center gap-2 rounded-full border bg-card/60 px-3 py-1 font-sans text-xs font-normal text-secondary-foreground backdrop-blur-sm">
              <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
              Sistema de turnos online en Paraguay
            </h1>
          </HeroItem>

          <p className="mt-5 font-heading text-[42px] leading-[1.02] font-bold tracking-tight sm:text-6xl lg:text-[3.5rem]">
            <HeroItem as="span" className="block">
              Tu agenda,
            </HeroItem>
            <HeroItem as="span" className="block text-primary">
              siempre en orden.
            </HeroItem>
          </p>

          <HeroItem>
            <p className="mt-5 max-w-lg text-base text-muted-foreground sm:text-lg">
              Agenda de turnos online para cualquier negocio: tus clientes reservan solos desde tu link, vos ves el
              día de un vistazo y les mandás el recordatorio por WhatsApp con un toque.
            </p>
          </HeroItem>

          <HeroItem className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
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
              className="hidden h-12 bg-card/40 px-6 text-[15px] backdrop-blur-sm sm:inline-flex"
            >
              Ya tengo cuenta
            </Button>
          </HeroItem>

          <HeroItem>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              {HIGHLIGHTS.map((text) => (
                <li key={text} className="flex items-center gap-1.5">
                  <Check className="size-4 text-primary" strokeWidth={2.5} aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
          </HeroItem>
        </HeroGroup>

        {/* Muestra del panel: lo mismo que ven al entrar, moviéndose sola (un rato del día). */}
        <HeroPanel>
          <HeroDemo />
        </HeroPanel>
      </div>
    </section>
  );
}

/** Franja de datos concretos del producto, debajo de la portada. */
function TrustStrip() {
  return (
    <section aria-label="Lo que ya trae TurnoPy" className="border-b bg-card">
      <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-3 px-5 py-5 text-[13px] leading-snug sm:px-8 sm:py-6 sm:text-sm lg:grid-cols-4">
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

