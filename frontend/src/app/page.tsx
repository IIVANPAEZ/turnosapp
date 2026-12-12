import Link from "next/link";
import { ArrowRight, Check, Globe } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { TodayPanel } from "@/components/today/today-panel";
import { DEMO_APPOINTMENTS, DEMO_HOURS, DEMO_NOW } from "@/components/today/demo-day";
import { DEFAULT_TIMEZONE } from "@/lib/config";
import { Audience, Faq, Features, FinalCta, HowItWorks, Pricing, SiteFooter } from "@/components/landing/sections";

const HIGHLIGHTS = ["Listo en 2 minutos", "Sin instalar nada", "Desde el celular o la compu"];

/** Página de inicio pública: presenta TurnoPy y lleva a crear cuenta o ingresar. */
export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Audience />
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
          <Button render={<Link href="/registro" />} nativeButton={false}>
            Quiero mi cuenta
          </Button>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="glow-marca relative overflow-hidden border-b">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-12 pb-16 sm:px-8 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pt-24 lg:pb-24">
        <div className="flex flex-col items-start">
          <span className="inline-flex items-center gap-2 rounded-full border bg-card/60 px-3 py-1 text-xs text-secondary-foreground backdrop-blur-sm">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
            Para cualquier negocio que trabaje con turnos
          </span>

          <h1 className="mt-5 text-[40px] leading-[1.04] font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Tu agenda,
            <br />
            <span className="text-primary">siempre en orden.</span>
          </h1>

          <p className="mt-5 max-w-lg text-base text-muted-foreground sm:text-lg">
            Tus clientes reservan solos desde tu link, vos ves el día de un vistazo y les mandás el recordatorio
            por WhatsApp con un toque.
          </p>

          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button render={<Link href="/registro" />} nativeButton={false} size="lg" className="h-12 px-6 text-[15px]">
              Quiero mi cuenta <ArrowRight data-icon="inline-end" />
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
            className="bg-card/80 shadow-[0_32px_80px_-32px_var(--shadow-strong)] backdrop-blur-sm"
          />
          <OnlineBookingToast />
        </div>
      </div>
    </section>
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
          Carla Duarte · Barba · <span className="font-mono tabular">sáb 10:30</span>
        </p>
      </div>
    </div>
  );
}
