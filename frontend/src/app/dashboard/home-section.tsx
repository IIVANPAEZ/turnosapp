import { cn } from "@/lib/utils";

/**
 * Sección del Inicio con el título afuera del cuadro: el título va sobre el fondo
 * de la página y abajo el contenido en una lista blanca simple (`HomeList`).
 */
export function HomeSection({
  title,
  detail,
  aside,
  id,
  className,
  children,
}: {
  title: React.ReactNode;
  detail?: React.ReactNode;
  /** A la derecha del título: un estado o una acción chica. */
  aside?: React.ReactNode;
  id?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={cn("flex scroll-mt-6 flex-col gap-3 pt-3", className)}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
          {detail && <p className="mt-0.5 max-w-[60ch] text-sm text-muted-foreground">{detail}</p>}
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </header>
      {children}
    </section>
  );
}

/** Lista blanca con renglones separados. */
export function HomeList({ className, children }: { className?: string; children: React.ReactNode }) {
  return <ul className={cn("divide-y overflow-hidden rounded-xl bg-card shadow-[var(--card-shadow)] ring-1 ring-border", className)}>{children}</ul>;
}
