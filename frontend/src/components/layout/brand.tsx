import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";
import { LogoMark } from "./logo-mark";

type BrandProps = {
  /** Línea debajo del nombre (ej. el nombre del negocio). `null` para no mostrarla. */
  subtitle?: React.ReactNode;
  className?: string;
  /** Sobre fondo oscuro (barra lateral azul noche). */
  tone?: "light" | "dark";
};

/** "TurnoPy" con el "Py" en el color de acento. */
function Wordmark({ dark }: { dark?: boolean }) {
  const accentFrom = APP_NAME.length - 2;
  return (
    <>
      {APP_NAME.slice(0, accentFrom)}
      <span className={dark ? "text-sidebar-highlight" : "text-primary"}>{APP_NAME.slice(accentFrom)}</span>
    </>
  );
}

export function Brand({ subtitle = "Gestión de turnos", className, tone = "light" }: BrandProps) {
  const dark = tone === "dark";
  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <LogoMark className={cn(dark && "ring-1 ring-white/15")} />
      <div className="min-w-0">
        <p className="font-heading text-[15px] font-semibold leading-tight tracking-tight">
          <Wordmark dark={dark} />
        </p>
        {subtitle != null && <div className={cn("truncate text-[11.5px] leading-tight", dark ? "text-sidebar-muted" : "text-muted-foreground")}>{subtitle}</div>}
      </div>
    </div>
  );
}
