import { MapPin, Navigation } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * "Dónde te atienden": el mapa del local arriba (a sangre), nombre y dirección, y "Abrir en Google Maps".
 * Misma tarjeta en la confirmación de la reserva y en Mi turno. Nunca inventa una ubicación:
 * sin link de Maps no hay mapa ni botón; sin dirección ni link, no se muestra.
 * `map`: el `BusinessMap` (componente del servidor) con `rounded-none ring-0`.
 */
export function PlaceCard({
  name,
  place,
  mapsUrl,
  map,
  className,
}: {
  name: string;
  place: string | null;
  mapsUrl: string | null;
  map?: React.ReactNode;
  className?: string;
}) {
  if (!place && !mapsUrl) return null;
  return (
    <section
      aria-label={`Dónde queda ${name}`}
      className={cn("overflow-hidden rounded-2xl bg-card shadow-[var(--card-shadow)] ring-1 ring-border", className)}
    >
      {mapsUrl && map}
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <MapPin className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">Dónde te atienden</p>
            <p className="font-semibold">{name}</p>
            {place && <p className="mt-0.5 text-sm text-secondary-foreground">{place}</p>}
          </div>
        </div>
        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 items-center justify-center gap-2 rounded-xl border bg-card text-sm font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-primary-soft/60"
          >
            <Navigation className="size-4" /> Abrir en Google Maps
          </a>
        )}
      </div>
    </section>
  );
}
