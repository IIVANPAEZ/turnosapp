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

  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-4 px-4 pt-6 pb-5 sm:pt-8">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary font-heading text-xl font-semibold text-primary-foreground">
            {turn.business.name.trim().charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl leading-tight font-semibold tracking-tight sm:text-2xl">{turn.business.name}</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">Hola {turn.clientName}, este es tu turno</p>
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-2xl px-4 pt-5">
        <TurnView turn={turn} today={todayYMD(turn.business.timezone)} maxDays={business?.maxDays ?? 30} />
      </div>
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
