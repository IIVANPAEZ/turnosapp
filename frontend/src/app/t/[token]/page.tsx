import type { Metadata } from "next";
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
    <main className="glow-ambar min-h-screen">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-8 pb-36 sm:pt-12">
        {/* El código y los datos del turno se resuelven al visitar: van dentro de Suspense. */}
        <Suspense fallback={<TurnSkeleton />}>
          <TurnContent params={params} />
        </Suspense>
        <footer className="pt-4 text-center text-xs text-faint">
          Turnos con <span className="font-medium text-muted-foreground">{APP_NAME}</span>
        </footer>
      </div>
    </main>
  );
}

async function TurnContent({ params }: Pick<PageProps<"/t/[token]">, "params">) {
  const { token } = await params;
  const turn = await getClientTurn(token);
  if (!turn) notFound();

  // Hasta cuántos días adelante se puede elegir (lo mismo que la reserva online).
  const business = turn.canReschedule ? await getPublicBusiness(turn.business.slug) : null;

  return (
    <>
      <header className="flex items-center gap-4">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-2xl font-semibold text-primary-foreground shadow-[0_8px_30px_-10px_color-mix(in_oklab,var(--primary)_70%,transparent)]">
          {turn.business.name.trim().charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">{turn.business.name}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Hola {turn.clientName}, este es tu turno</p>
        </div>
      </header>
      <TurnView turn={turn} today={todayYMD(turn.business.timezone)} maxDays={business?.maxDays ?? 30} />
    </>
  );
}

function TurnSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6" aria-busy="true">
      <div className="flex items-center gap-4">
        <div className="size-14 rounded-2xl bg-raised" />
        <div className="flex flex-col gap-2">
          <div className="h-7 w-52 rounded bg-raised" />
          <div className="h-4 w-40 rounded bg-raised/60" />
        </div>
      </div>
      <div className="h-28 rounded-2xl bg-card" />
      <div className="h-12 rounded-xl bg-card" />
      <div className="h-11 rounded-xl bg-card" />
    </div>
  );
}
