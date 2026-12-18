import Link from "next/link";
import { BusinessCover, BusinessLogo } from "@/components/public/business-hero";
import { BusinessMap } from "@/components/public/business-map";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CalendarOff, MapPin, MessageCircle } from "lucide-react";
import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";
import { BUSINESS_CATEGORIES } from "@/lib/business/schemas";
import { DirectionsLink } from "@/components/business/directions-link";
import { getPublicBusiness, getPublicHours, getPublicServices, type PublicBusiness } from "@/lib/public/data";
import { openStatus, weekDays, type DayHours, type OpenStatus } from "@/lib/public/opening-hours";
import { OpenBadge, WeekStrip } from "@/components/public/opening-hours";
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

  // Pantalla grande: los datos del negocio van en la columna izquierda (en el celular, en el encabezado).
  const aside = (
    <section aria-label={`Sobre ${business.name}`} className="rounded-2xl bg-card p-6 ring-1 ring-border">
      <BusinessDetails business={business} contact={contact} stacked />
    </section>
  );

  return (
    <>
      <BusinessHeader business={business} contact={contact} status={status} week={week} />

      {!business.bookingEnabled || services.length === 0 ? (
        <PublicColumns aside={aside}>
          <section className="flex flex-col items-center gap-3 rounded-2xl bg-card px-6 py-12 text-center ring-1 ring-border">
            <CalendarOff className="size-6 text-faint" />
            <h2 className="font-medium">
              {business.bookingEnabled ? "Todavía no hay servicios para reservar" : "Las reservas online están pausadas"}
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              {contact ? "Escribinos por WhatsApp y coordinamos tu turno." : "Volvé a intentar más tarde."}
            </p>
          </section>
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
        />
      )}
    </>
  );
}

function BusinessHeader({
  business: b,
  contact,
  status,
  week,
}: {
  business: PublicBusiness;
  contact: string | null;
  status: OpenStatus | null;
  week: DayHours[] | null;
}) {
  const category = BUSINESS_CATEGORIES.find((c) => c.value === b.category);
  return (
    <header className="border-b bg-card">
      {/* Portada a lo ancho (como en las redes) y el logo montado encima. Más baja en pantalla grande.
          Sin portada no hay franja: el logo queda apoyado junto al nombre, con su borde fino. */}
      {b.coverUrl && (
        <div className="mx-auto w-full max-w-2xl sm:px-4 sm:pt-4 lg:max-w-6xl lg:px-8 lg:pt-6">
          <BusinessCover name={b.name} coverUrl={b.coverUrl} className="aspect-[3/1] sm:rounded-2xl lg:aspect-[5/1]" />
        </div>
      )}
      {/* lg:items-start: el logo queda montado sobre la portada aunque el bloque del nombre crezca (estado + semana). */}
      <div
        className={cn(
          "mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 pb-5 lg:max-w-6xl lg:flex-row lg:gap-5 lg:px-8 lg:pb-6",
          b.coverUrl ? "lg:items-start" : "pt-6 lg:items-center lg:pt-8",
        )}
      >
        <BusinessLogo
          name={b.name}
          logoUrl={b.logoUrl}
          className={cn(
            "size-22 text-3xl sm:size-28 sm:text-4xl lg:size-32",
            b.coverUrl ? "-mt-11 sm:-mt-14 sm:ml-4 lg:-mt-16 lg:ml-6" : "shadow-none ring-1 ring-border",
          )}
        />
        <div className={cn("min-w-0", b.coverUrl && "lg:pt-4")}>
          <h1 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">{b.name}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {category && category.value !== "other" ? category.label : "Reservá tu turno"}
          </p>
          {/* Cuándo atienden: abierto/cerrado y la semana en una fila (mismo lugar en celular y computadora). */}
          {status && <OpenBadge status={status} className="mt-2" />}
          {week && <WeekStrip days={week} className="mt-2.5" />}
        </div>
        {/* Celular: descripción, mapa, dirección, botones y redes; en pantalla grande, columna izquierda. */}
        <div className="lg:hidden">
          <BusinessDetails business={b} contact={contact} />
        </div>
      </div>
    </header>
  );
}

/**
 * Descripción, mapa, dirección, "Cómo llegar" y WhatsApp.
 * `stacked` (columna izquierda): botones a lo ancho, uno debajo del otro.
 * Celular: los dos botones lado a lado, para no empujar la reserva hacia abajo.
 */
function BusinessDetails({ business: b, contact, stacked }: { business: PublicBusiness; contact: string | null; stacked?: boolean }) {
  const place = [b.address, b.city].filter(Boolean).join(" · ");
  const hasSocials = Object.values(b.socials).some(Boolean);
  if (!b.description && !place && !contact && !b.mapsUrl && !hasSocials) return null;
  const whatsapp = contact && (
    <a
      href={contact}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-success/30 bg-success-soft px-3 text-sm font-medium text-success transition-colors hover:bg-success/20"
    >
      <MessageCircle className="size-4" /> {stacked ? "Consultar por WhatsApp" : "WhatsApp"}
    </a>
  );
  return (
    <div className={stacked ? "flex flex-col gap-4" : "flex flex-col gap-3"}>
      {b.description && (
        <p className={cn("leading-relaxed text-secondary-foreground", stacked ? "text-base" : "text-[15px]")}>{b.description}</p>
      )}
      <BusinessMap name={b.name} mapsUrl={b.mapsUrl} className="aspect-[16/11]" />
      {place && (
        <p className={cn("flex items-start gap-2 text-secondary-foreground", stacked ? "text-[15px]" : "text-sm")}>
          <MapPin className="mt-0.5 size-4 shrink-0 text-faint" />
          {/* Con link de Maps, la dirección también lo abre. */}
          {b.mapsUrl ? (
            <a
              href={b.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-line-strong underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
            >
              {place}
            </a>
          ) : (
            place
          )}
        </p>
      )}
      {(b.mapsUrl || contact) && (
        <div
          className={
            stacked
              ? "flex flex-col gap-2.5 [&>a]:h-11 [&>a]:text-[15px]"
              : "grid auto-cols-fr grid-flow-col gap-2 [&>a]:justify-center"
          }
        >
          <DirectionsLink href={b.mapsUrl} className={stacked ? "justify-center" : "h-10 justify-center"} />
          {whatsapp}
        </div>
      )}
      <SocialLinks name={b.name} socials={b.socials} />
    </div>
  );
}

function PublicSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true">
      <div className="border-b bg-card">
        <div className="mx-auto w-full max-w-2xl sm:px-4 sm:pt-4 lg:max-w-6xl lg:px-8 lg:pt-6">
          <div className="aspect-[3/1] bg-inset sm:rounded-2xl lg:aspect-[5/1]" />
        </div>
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 pb-5 lg:max-w-6xl lg:flex-row lg:items-start lg:gap-5 lg:px-8 lg:pb-6">
          <div className="-mt-11 size-22 rounded-full bg-raised ring-4 ring-card sm:-mt-14 sm:ml-4 sm:size-28 lg:-mt-16 lg:ml-6 lg:size-32" />
          <div className="flex flex-col gap-2 lg:pt-4">
            <div className="h-7 w-52 rounded bg-raised" />
            <div className="h-4 w-24 rounded bg-inset" />
          </div>
        </div>
      </div>
      <PublicColumns aside={<div className="h-56 rounded-2xl bg-card ring-1 ring-border" />}>
        <div className="h-10 rounded-lg bg-inset" />
        <div className="h-56 rounded-2xl bg-card ring-1 ring-border" />
        <div className="h-16 rounded-2xl bg-card ring-1 ring-border" />
      </PublicColumns>
    </div>
  );
}
