import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Logo del negocio en círculo blanco (sobre la portada). Sin logo: la inicial en azul.
 * `unoptimized`: las imágenes ya vienen achicadas (400×400) desde el navegador.
 */
export function BusinessLogo({
  name,
  logoUrl,
  className,
}: {
  name: string;
  logoUrl: string | null;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-card ring-4 ring-card shadow-[0_8px_24px_-12px_var(--shadow-strong)]",
        className,
      )}
    >
      {logoUrl ? (
        <Image src={logoUrl} alt={`Logo de ${name}`} fill sizes="128px" unoptimized className="object-cover" />
      ) : (
        <span
          aria-hidden="true"
          className="flex size-full items-center justify-center bg-primary-soft font-heading font-semibold text-primary"
        >
          {name.trim().charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}

/** Portada del negocio (1500×500). Sin portada: franja azul suave con puntitos, nunca vacía. */
export function BusinessCover({ name, coverUrl, className }: { name: string; coverUrl: string | null; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-primary-soft", className)}>
      {coverUrl ? (
        <Image src={coverUrl} alt={`Portada de ${name}`} fill sizes="(max-width: 768px) 100vw, 768px" unoptimized priority className="object-cover" />
      ) : (
        <div aria-hidden="true" className="puntos-marca absolute inset-0 opacity-70" />
      )}
    </div>
  );
}
