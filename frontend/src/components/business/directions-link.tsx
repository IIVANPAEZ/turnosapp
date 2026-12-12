import { Navigation } from "lucide-react";
import { cn } from "@/lib/utils";

/** "Cómo llegar": abre la ubicación que cargó el negocio en Google Maps. Sin link, no se muestra. */
export function DirectionsLink({ href, className }: { href: string | null | undefined; className?: string }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border bg-card px-3 text-sm font-medium text-primary transition-colors hover:bg-primary-soft",
        className,
      )}
    >
      <Navigation className="size-4" /> Cómo llegar
    </a>
  );
}
