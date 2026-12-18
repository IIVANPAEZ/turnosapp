import { Suspense } from "react";
import { mapEmbedUrl } from "@/lib/business/maps";
import { getMapPoint } from "@/lib/public/map-point";
import { cn } from "@/lib/utils";

type BusinessMapProps = {
  name: string;
  mapsUrl: string | null;
  className?: string;
};

/**
 * Mapa de Google con el punto exacto del local (sale del link de Maps del negocio).
 * Carga aparte (no frena la página) y solo cuando aparece en pantalla. Sin link: no se muestra.
 * En el celular es una vista previa: tocarlo abre Google Maps (moverlo trabaría el deslizar de la página).
 */
export function BusinessMap(props: BusinessMapProps) {
  if (!props.mapsUrl) return null;
  return (
    <Suspense fallback={<div className={cn("animate-pulse rounded-xl bg-inset", props.className)} />}>
      <MapFrame {...props} />
    </Suspense>
  );
}

async function MapFrame({ name, mapsUrl, className }: BusinessMapProps) {
  const point = await getMapPoint(mapsUrl);
  if (!point || !mapsUrl) return null;
  return (
    <a
      href={mapsUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Ver ${name} en Google Maps`}
      className={cn("relative block overflow-hidden rounded-xl bg-inset ring-1 ring-border lg:pointer-events-none", className)}
    >
      <iframe
        src={mapEmbedUrl(point)}
        title={`Mapa de ${name}`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        tabIndex={-1}
        className="pointer-events-none absolute inset-0 size-full border-0 lg:pointer-events-auto"
      />
    </a>
  );
}
