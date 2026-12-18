import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { DirectionsLink } from "@/components/business/directions-link";
import { PublicColumns } from "@/components/public/booking-parts";
import { BusinessMap } from "@/components/public/business-map";
import { BusinessLogo } from "@/components/public/business-hero";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { APP_NAME } from "@/lib/config";
import { getPublicBusiness } from "@/lib/public/data";
import { getClientTurn } from "@/lib/public/turn";
import { todayYMD } from "@/lib/time/zone";
import { TurnView } from "./turn-view";

/** Link privado del cliente: que no aparezca en buscadores. */
export const metadata: Metadata = {
  title: { absolute: `Tu turno · ${APP_NAME}` },
  robots: { index: false, follow: false },
};

export default function ClientTurnPage({ params }: PageProps<"/t/[token]">) {
  return (
    <main className="min-h-screen bg-background pb-36">
      {/* El código y los datos del turno se resuelven al visitar: van dentro de Suspense. */}
      <Suspense fallback={<TurnSkeleton />}>
        <TurnContent params={params} />
      </Suspense>
      <footer className="pt-8 text-center text-xs text-faint">
        Turnos con <span className="font-medium text-muted-foreground">{APP_NAME}</span>
      </footer>
    </main>
  );
}

async function TurnContent({ params }: Pick<PageProps<"/t/[token]">, "params">) {
  const { token } = await params;
  const turn = await getClientTurn(token);
  if (!turn) notFound();

  // Hasta cuántos días adelante se puede elegir (lo mismo que la reserva online).
  const business = turn.canReschedule ? await getPublicBusiness(turn.business.slug) : null;

  // Pantalla grande: "Dónde te atienden" a la izquierda y el turno a la derecha (si el negocio cargó su dirección).
  const { place, mapsUrl } = turn.business;
  const aside =
    place || mapsUrl ? (
      <section aria-label="Dónde te atienden" className="flex flex-col gap-4 rounded-2xl bg-card p-6 ring-1 ring-border">
        <h2 className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Dónde te atienden</h2>
        <BusinessMap name={turn.business.name} mapsUrl={mapsUrl} className="aspect-[16/11]" />
        <div className="text-[15px]">
          <p className="font-medium">{turn.business.name}</p>
          {place && (
            <p className="mt-1 flex items-start gap-1.5 text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0 text-faint" /> {place}
            </p>
          )}
        </div>
        <DirectionsLink href={mapsUrl} className="h-11 justify-center text-[15px]" />
      </section>
    ) : null;
  const width = aside ? "max-w-2xl lg:max-w-6xl lg:px-8" : "max-w-2xl";

  return (
    <>
      <header className="border-b bg-card">
        <div className={`mx-auto flex w-full items-center gap-4 px-4 pt-6 pb-5 sm:pt-8 ${width}`}>
          <BusinessLogo name={turn.business.name} logoUrl={turn.business.logoUrl} className="size-14 text-xl ring-1 ring-border lg:size-16 lg:text-2xl" />
          <div className="min-w-0">
            <h1 className="text-xl leading-tight font-semibold tracking-tight sm:text-2xl">{turn.business.name}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">Hola {turn.clientName}, este es tu turno</p>
          </div>
        </div>
      </header>
      <PublicColumns aside={aside}>
        <TurnView
          turn={turn}
          today={todayYMD(turn.business.timezone)}
          maxDays={business?.maxDays ?? 30}
          map={mapsUrl ? <BusinessMap name={turn.business.name} mapsUrl={mapsUrl} className="aspect-[16/11]" /> : null}
        />
      </PublicColumns>
    </>
  );
}

function TurnSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true">
      <div className="border-b bg-card">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-4 px-4 pt-6 pb-5 sm:pt-8">
          <div className="size-12 rounded-2xl bg-raised" />
          <div className="flex flex-col gap-2">
            <div className="h-6 w-48 rounded bg-raised" />
            <div className="h-4 w-40 rounded bg-inset" />
          </div>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-5">
        <div className="h-16 rounded-2xl bg-inset" />
        <div className="h-72 rounded-2xl bg-card ring-1 ring-border" />
        <div className="h-11 rounded-xl bg-card ring-1 ring-border" />
      </div>
    </div>
  );
}
