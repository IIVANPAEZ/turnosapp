import Link from "next/link";
import { BusinessCover, BusinessLogo } from "@/components/public/business-hero";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CalendarOff, MapPin, MessageCircle } from "lucide-react";
import { APP_NAME } from "@/lib/config";
import { BUSINESS_CATEGORIES } from "@/lib/business/schemas";
import { DirectionsLink } from "@/components/business/directions-link";
import { getPublicBusiness, getPublicServices, type PublicBusiness } from "@/lib/public/data";
import { todayYMD } from "@/lib/time/zone";
import { whatsAppLink } from "@/lib/whatsapp";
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
    <main className="min-h-screen bg-background pb-36">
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

  const services = business.bookingEnabled ? await getPublicServices(slug) : [];
  const contact = whatsAppLink(business.whatsapp, `Hola, quería consultar por un turno en ${business.name}.`);

  return (
    <>
      <BusinessHeader business={business} contact={contact} />

      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-5">
        {!business.bookingEnabled || services.length === 0 ? (
          <section className="flex flex-col items-center gap-3 rounded-2xl bg-card px-6 py-12 text-center ring-1 ring-border">
            <CalendarOff className="size-6 text-faint" />
            <h2 className="font-medium">
              {business.bookingEnabled ? "Todavía no hay servicios para reservar" : "Las reservas online están pausadas"}
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              {contact ? "Escribinos por WhatsApp y coordinamos tu turno." : "Volvé a intentar más tarde."}
            </p>
          </section>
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
          />
        )}
      </div>
    </>
  );
}

function BusinessHeader({ business: b, contact }: { business: PublicBusiness; contact: string | null }) {
  const category = BUSINESS_CATEGORIES.find((c) => c.value === b.category);
  const place = [b.address, b.city].filter(Boolean).join(" · ");
  return (
    <header className="border-b bg-card">
      {/* Portada a lo ancho de la columna (como en las redes) y el logo montado encima. */}
      <div className="mx-auto w-full max-w-2xl sm:px-4 sm:pt-4">
        <BusinessCover name={b.name} coverUrl={b.coverUrl} className="aspect-[3/1] sm:rounded-2xl" />
      </div>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 pb-5">
        <BusinessLogo name={b.name} logoUrl={b.logoUrl} className="-mt-11 size-22 text-3xl sm:-mt-14 sm:ml-4 sm:size-28 sm:text-4xl" />
        <div className="min-w-0">
          <h1 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">{b.name}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {category && category.value !== "other" ? category.label : "Reservá tu turno"}
          </p>
        </div>
      {b.description && <p className="text-[15px] leading-relaxed text-secondary-foreground">{b.description}</p>}
      {(place || contact || b.mapsUrl) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {place && (
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <MapPin className="size-4 text-faint" /> {place}
            </span>
          )}
          <DirectionsLink href={b.mapsUrl} />
          {contact && (
            <a
              href={contact}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-success/30 bg-success-soft px-3 font-medium text-success transition-colors hover:bg-success/20"
            >
              <MessageCircle className="size-4" /> Consultar por WhatsApp
            </a>
          )}
        </div>
      )}
      </div>
    </header>
  );
}

function PublicSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true">
      <div className="border-b bg-card">
        <div className="mx-auto w-full max-w-2xl sm:px-4 sm:pt-4">
          <div className="aspect-[3/1] bg-inset sm:rounded-2xl" />
        </div>
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 pb-5">
          <div className="-mt-11 size-22 rounded-full bg-raised ring-4 ring-card sm:-mt-14 sm:ml-4 sm:size-28" />
          <div className="h-7 w-52 rounded bg-raised" />
          <div className="h-4 w-24 rounded bg-inset" />
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-5">
        <div className="h-10 rounded-lg bg-inset" />
        <div className="h-56 rounded-2xl bg-card ring-1 ring-border" />
        <div className="h-16 rounded-2xl bg-card ring-1 ring-border" />
      </div>
    </div>
  );
}
