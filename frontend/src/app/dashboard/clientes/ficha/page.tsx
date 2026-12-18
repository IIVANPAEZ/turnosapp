import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireBusiness } from "@/lib/auth/dal";
import { getClientDetail } from "@/lib/clients/actions";
import { getServices } from "@/lib/services/data";
import { planFeatures } from "@/lib/plans";
import { todayYMD } from "@/lib/time/zone";
import { ClientRecord } from "./client-record";

export const metadata: Metadata = { title: "Ficha del cliente" };

/** Ficha completa: /dashboard/clientes/ficha?id=… (ruta fija; la barra del panel lee la dirección). */
export default function ClientRecordPage({ searchParams }: PageProps<"/dashboard/clientes/ficha">) {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      {/* Lee sesión y negocio: con cacheComponents va dentro de Suspense. */}
      <Suspense fallback={<RecordSkeleton />}>
        <RecordContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function RecordContent({ searchParams }: Pick<PageProps<"/dashboard/clientes/ficha">, "searchParams">) {
  const [{ business }, params] = await Promise.all([requireBusiness(), searchParams]);
  const id = typeof params.id === "string" ? params.id : "";
  // La ficha completa es del Profesional: en el Básico, la lista muestra el aviso.
  if (!planFeatures(business.plan).clientHistory) redirect(`/dashboard/clientes?cliente=${encodeURIComponent(id)}`);

  const [detail, services] = await Promise.all([getClientDetail(id), getServices()]);
  if (!detail) notFound();

  return (
    <ClientRecord
      detail={detail}
      today={todayYMD(business.timezone)}
      services={services
        .filter((s) => s.isActive)
        .map((s) => ({ id: s.id, name: s.name, durationMinutes: s.durationMinutes, price: s.price, priceType: s.priceType }))}
    />
  );
}

function RecordSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6" aria-busy="true">
      <div className="h-4 w-20 rounded bg-raised/60" />
      <div className="h-40 rounded-xl bg-card" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="h-96 rounded-xl bg-card" />
        <div className="h-64 rounded-xl bg-card" />
      </div>
    </div>
  );
}
