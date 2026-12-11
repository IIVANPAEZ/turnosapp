import { cn } from "@/lib/utils";

/**
 * Logo de TurnoPy: una "T" con un tilde de confirmado ("turno confirmado")
 * dentro de un cuadrado del color de acento (ámbar en oscuro, azul en claro).
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-9 shrink-0 rounded-[28%]", className)}>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <g className="stroke-primary-foreground" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9.5 10.5h13M16 10.5v6" strokeWidth="3.4" />
        <path d="M11.5 20.5l3.4 3.2 6.2-6.4" strokeWidth="3.2" />
      </g>
    </svg>
  );
}
