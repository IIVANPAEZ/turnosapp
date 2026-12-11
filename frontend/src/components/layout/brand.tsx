import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";
import { LogoMark } from "./logo-mark";

type BrandProps = {
  /** Línea debajo del nombre (ej. el nombre del negocio). `null` para no mostrarla. */
  subtitle?: React.ReactNode;
  className?: string;
};

/** "TurnoPy" con el "Py" en el color de acento. */
function Wordmark() {
  const accentFrom = APP_NAME.length - 2;
  return (
    <>
      {APP_NAME.slice(0, accentFrom)}
      <span className="text-primary">{APP_NAME.slice(accentFrom)}</span>
    </>
  );
}

export function Brand({ subtitle = "Gestión de turnos", className }: BrandProps) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <LogoMark />
      <div className="min-w-0">
        <p className="font-heading text-[15px] font-semibold leading-tight tracking-tight">
          <Wordmark />
        </p>
        {subtitle != null && <div className="truncate text-[11.5px] leading-tight text-muted-foreground">{subtitle}</div>}
      </div>
    </div>
  );
}
