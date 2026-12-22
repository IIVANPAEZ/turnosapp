import Link from "next/link";
import { BusinessCover, BusinessLogo } from "@/components/public/business-hero";
import { BusinessMap } from "@/components/public/business-map";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CalendarOff, ChevronRight, MapPin, MessageCircle } from "lucide-react";
import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";
import { BUSINESS_CATEGORIES } from "@/lib/business/schemas";
import { getPublicBusiness, getPublicHours, getPublicServices, type PublicBusiness } from "@/lib/public/data";
import { openStatus, weekDays, type DayHours, type OpenStatus } from "@/lib/public/opening-hours";
import { HoursList, OpenBadge } from "@/components/public/opening-hours";
import { SocialLinks } from "@/components/public/social-links";
import { todayYMD } from "@/lib/time/zone";
import { whatsAppLink } from "@/lib/whatsapp";
import { PublicColumns } from "@/components/public/booking-parts";
import { BookingFlow } from "./booking-flow";

/** Título y descripción para cuando se comparte el link (WhatsApp, Instagram, Google). */
export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const business = await getPublicBusiness(slug);
  if (!business) return { title: "Página no encontrada" };
  const where = [business.city].filter(Boolean).join(", ");
  const description =
    business.description ?? `Reservá tu turno en ${business.name}${where ? ` (${where})` : ""}, en pocos segundos.`;
  return {
    title: { absolute: `${business.name} · Reservá tu turno` },
    description,
    alternates: { canonical: `/${business.slug}` },
    openGraph: {
      title: `${business.name} · Reservá tu turno`,
      description,
      url: `/${business.slug}`,
      siteName: APP_NAME,
      locale: "es_PY",
      type: "website",
    },
  };
}

export default function PublicBookingPage({ params }: PageProps<"/[slug]">) {
  return (
    // Fondo liso: el negocio va en una franja blanca y cada paso en su tarjeta.
    <main className="min-h-screen bg-background pb-36 lg:pb-12">
      {/* params y datos del negocio se resuelven al visitar: van dentro de Suspense. */}
      <Suspense fallback={<PublicSkeleton />}>
        <PublicContent params={params} />
      </Suspense>
      <footer className="pt-8 text-center text-xs text-faint">
        {/* Lleva a la landing: cada página de reservas que se comparte suma visitas y enlaces a TurnoPy. */}
        Reservas con{" "}
        <Link href="/" className="font-medium text-muted-foreground hover:text-primary hover:underline">
          {APP_NAME}
        </Link>
        {" · "}
        <Link href="/" className="hover:text-primary hover:underline">
          Sistema de turnos online
        </Link>
      </footer>
    </main>
  );
}

async function PublicContent({ params }: Pick<PageProps<"/[slug]">, "params">) {
  const { slug } = await params;
  const business = await getPublicBusiness(slug);
  if (!business) notFound();

  const [services, hoursData] = await Promise.all([
    business.bookingEnabled ? getPublicServices(slug) : Promise.resolve([]),
    getPublicHours(slug),
  ]);
  const contact = whatsAppLink(business.whatsapp, `Hola, quería consultar por un turno en ${business.name}.`);
  // "Abierto ahora" y la semana se calculan con la hora del negocio al momento de la visita.
  const now = new Date();
  const status = openStatus(hoursData, now, business.timezone);
  const week = status ? weekDays(hoursData, now, business.timezone) : null;

  // Los datos del negocio: columna izquierda en pantalla grande; en el celular, debajo de la reserva.
  const aside = <BusinessInfo business={business} contact={contact} week={week} />;

  return (
    <>
      <BusinessHeader business={business} contact={contact} status={status} />

      {!business.bookingEnabled || services.length === 0 ? (
        <PublicColumns aside={aside}>
          <section className="flex flex-col items-center gap-3 rounded-2xl bg-card px-6 py-12 text-center shadow-[var(--card-shadow)] ring-1 ring-border">
            <CalendarOff className="size-6 text-faint" />
            <h2 className="font-medium">
              {business.bookingEnabled ? "Todavía no hay servicios para reservar" : "Las reservas online están pausadas"}
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              {contact ? "Escribinos por WhatsApp y coordinamos tu turno." : "Volvé a intentar más tarde."}
            </p>
          </section>
          <div className="lg:hidden">{aside}</div>
        </PublicColumns>
      ) : (
        <BookingFlow
          business={{
            name: business.name,
            slug: business.slug,
            timezone: business.timezone,
            whatsapp: business.whatsapp,
            place: [business.address, business.city].filter(Boolean).join(" · ") || null,
            mapsUrl: business.mapsUrl,
          }}
          services={services}
          today={todayYMD(business.timezone)}
          maxDays={business.maxDays}
          aside={aside}
          map={<BusinessMap name={business.name} mapsUrl={business.mapsUrl} className="aspect-[16/10] rounded-none ring-0" />}
        />
      )}
    </>
  );
}

/**
 * Encabezado compacto: logo, nombre, rubro · abierto/cerrado y la dirección (abre Google Maps).
 * Con portada, el logo se apoya sobre su borde. En pantalla grande, WhatsApp a la derecha.
 */
function BusinessHeader({
  business: b,
  contact,
  status,
}: {
  business: PublicBusiness;
  contact: string | null;
  status: OpenStatus | null;
}) {
  const category = BUSINESS_CATEGORIES.find((c) => c.value === b.category);
  const place = [b.address, b.city].filter(Boolean).join(" · ");
  return (
    <header className="border-b bg-card">
      {b.coverUrl && (
        <div className="mx-auto w-full max-w-2xl sm:px-4 sm:pt-4 lg:max-w-6xl lg:px-8 lg:pt-6">
          <BusinessCover name={b.name} coverUrl={b.coverUrl} className="aspect-[3/1] sm:rounded-2xl lg:aspect-[6/1]" />
        </div>
      )}
      <div
        className={cn(
          "mx-auto flex w-full max-w-2xl gap-4 px-4 pb-5 lg:max-w-6xl lg:gap-5 lg:px-8 lg:pb-6",
          b.coverUrl ? "items-end" : "items-center pt-5 lg:pt-7",
        )}
      >
        <BusinessLogo
          name={b.name}
          logoUrl={b.logoUrl}
          className={cn(
            "size-16 text-2xl sm:size-20 sm:text-3xl",
            b.coverUrl ? "-mt-8 self-start sm:-mt-10 lg:ml-4" : "shadow-none ring-1 ring-border",
          )}
        />
        <div className={cn("min-w-0 flex-1", b.coverUrl && "pt-3")}>
          <h1 className="text-xl leading-tight font-semibold tracking-tight sm:text-2xl lg:text-[1.75rem]">{b.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted-foreground">
            <span>{category && category.value !== "other" ? category.label : "Reservá tu turno"}</span>
            {status && (
              <>
                {/* Celular: el estado en su renglón (sin el punto separador colgando). */}
                <span aria-hidden="true" className="hidden text-faint sm:inline">
                  ·
                </span>
                <OpenBadge status={status} className="w-full sm:w-auto" />
              </>
            )}
          </div>
          {place && (
            <p className="mt-1.5 flex min-w-0 items-center gap-1.5 text-sm text-secondary-foreground">
              <MapPin className="size-3.5 shrink-0 text-faint" aria-hidden="true" />
              {b.mapsUrl ? (
                <a
                  href={b.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate underline decoration-line-strong underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
                >
                  {place}
                </a>
              ) : (
                <span className="truncate">{place}</span>
              )}
            </p>
          )}
        </div>
        {contact && (
          <a
            href={contact}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-10 shrink-0 items-center gap-2 self-center rounded-xl border border-success/30 bg-success-soft px-4 text-sm font-medium text-success transition-colors hover:bg-success/20 lg:inline-flex"
          >
            <MessageCircle className="size-4" /> Consultar por WhatsApp
          </a>
        )}
      </div>
    </header>
  );
}

/**
 * Tarjeta del negocio: sobre el negocio, horario de la semana, ubicación (compacta, sin mapa mientras se reserva:
 * el mapa aparece al confirmar) y contacto. Columna izquierda en pantalla grande; en el celular, debajo de la reserva.
 */
function BusinessInfo({
  business: b,
  contact,
  week,
}: {
  business: PublicBusiness;
  contact: string | null;
  week: DayHours[] | null;
}) {
  const hasSocials = Object.values(b.socials).some(Boolean);
  const hasPlace = !!b.address || !!b.mapsUrl;
  if (!b.description && !week && !hasPlace && !contact && !hasSocials) return null;
  return (
    <section
      aria-label={`Sobre ${b.name}`}
      className="divide-y overflow-hidden rounded-2xl bg-card shadow-[var(--card-shadow)] ring-1 ring-border"
    >
      {b.description && (
        <div className="px-5 py-5 sm:px-6">
          <InfoTitle>Sobre el negocio</InfoTitle>
          <p className="mt-2 text-[15px] leading-relaxed text-secondary-foreground">{b.description}</p>
        </div>
      )}
      {week && (
        <div className="px-5 py-5 sm:px-6">
          <InfoTitle>Horario de atención</InfoTitle>
          <HoursList days={week} className="-mx-2.5 mt-2" />
        </div>
      )}
      {hasPlace && (
        <div className="px-5 py-5 sm:px-6">
          <InfoTitle>Ubicación</InfoTitle>
          {/* Con link de Maps, toda la fila lo abre ("Cómo llegar"). */}
          {b.mapsUrl ? (
            <a
              href={b.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group -mx-2 mt-2 flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-inset"
            >
              <PlaceText business={b} />
              <span className="flex shrink-0 items-center gap-0.5 text-sm font-semibold text-primary">
                Cómo llegar <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </a>
          ) : (
            <div className="mt-2 flex items-center gap-3">
              <PlaceText business={b} />
            </div>
          )}
        </div>
      )}
      {(contact || hasSocials) && (
        <div className={cn("flex flex-col gap-3 px-5 py-5 sm:px-6", !hasSocials && "lg:hidden")}>
          <InfoTitle>{hasSocials ? (contact ? "Contacto y redes" : "Redes") : "Contacto"}</InfoTitle>
          {contact && (
            <a
              href={contact}
              target="_blank"
              rel="noopener noreferrer"
              // En pantalla grande ya está arriba, en el encabezado.
              className="flex h-11 items-center justify-center gap-2 rounded-xl border border-success/30 bg-success-soft text-sm font-medium text-success transition-colors hover:bg-success/20 lg:hidden"
            >
              <MessageCircle className="size-4" /> Consultar por WhatsApp
            </a>
          )}
          <SocialLinks name={b.name} socials={b.socials} />
        </div>
      )}
    </section>
  );
}

function InfoTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{children}</h2>;
}

/** Ícono y dirección (o "Ver en Google Maps" si solo cargó el link). */
function PlaceText({ business: b }: { business: PublicBusiness }) {
  return (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <MapPin className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 text-sm">
        <span className="block font-medium text-foreground">{b.address ?? "Ver en Google Maps"}</span>
        {b.city && <span className="block text-muted-foreground">{b.city}</span>}
      </span>
    </>
  );
}

function PublicSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true">
      <div className="border-b bg-card">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-4 px-4 pt-5 pb-5 lg:max-w-6xl lg:px-8 lg:pt-7 lg:pb-6">
          <div className="size-16 rounded-full bg-raised sm:size-20" />
          <div className="flex flex-col gap-2">
            <div className="h-6 w-52 rounded bg-raised" />
            <div className="h-4 w-40 rounded bg-inset" />
            <div className="h-4 w-48 rounded bg-inset" />
          </div>
        </div>
      </div>
      <PublicColumns aside={<div className="h-80 rounded-2xl bg-card ring-1 ring-border" />}>
        <div className="h-8 rounded-lg bg-inset" />
        <div className="h-72 rounded-2xl bg-card ring-1 ring-border" />
      </PublicColumns>
    </div>
  );
}
