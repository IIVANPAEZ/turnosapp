"use client";

import { createContext, use, useEffect, useState } from "react";
import { Check, Plus } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { NewAppointmentForm, type ServiceOption } from "./agenda/new-appointment-form";

type HomeActions = {
  /** Abre el panel "Nuevo turno". */
  openNew: () => void;
  /** Muestra un aviso verde arriba de la tarjeta "Hoy" (5 s). */
  notify: (message: string) => void;
  notice: string | null;
};

const HomeActionsContext = createContext<HomeActions | null>(null);

export function useHomeActions() {
  const ctx = use(HomeActionsContext);
  if (!ctx) throw new Error("useHomeActions va dentro de <HomeActionsProvider>");
  return ctx;
}

/**
 * Inicio: "Nuevo turno" se abre desde el encabezado de la página (como en la
 * agenda) y desde la tarjeta "Hoy" cuando está vacía. Este proveedor tiene el
 * panel una sola vez y el aviso de "listo".
 */
export function HomeActionsProvider({
  services,
  today,
  children,
}: {
  services: ServiceOption[];
  today: string;
  children: React.ReactNode;
}) {
  const isMobile = useMediaQuery("(max-width: 639px)");
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  return (
    <HomeActionsContext value={{ openNew: () => setCreating(true), notify: setNotice, notice }}>
      {children}
      <Sheet open={creating} onOpenChange={setCreating}>
        <SheetContent
          side={isMobile ? "bottom" : "center"}
          className={cn("gap-0 p-0", isMobile ? "rounded-t-2xl data-[side=bottom]:h-[94dvh]" : "sm:max-w-lg")}
        >
          <SheetHeader className="px-5 pt-5 pb-4">
            <SheetTitle className="text-lg">Nuevo turno</SheetTitle>
            <SheetDescription>Cliente, servicio, día y hora.</SheetDescription>
          </SheetHeader>
          {creating && (
            <NewAppointmentForm
              services={services}
              initialDate={today}
              today={today}
              onCancel={() => setCreating(false)}
              onDone={(_id, message) => {
                setCreating(false);
                setNotice(message);
              }}
            />
          )}
        </SheetContent>
      </Sheet>
    </HomeActionsContext>
  );
}

/** Botón "+ Nuevo turno" del inicio. */
export function NewAppointmentButton({ className }: { className?: string }) {
  const { openNew } = useHomeActions();
  return (
    <button
      type="button"
      onClick={openNew}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-[color-mix(in_oklch,var(--primary),black_12%)]",
        className,
      )}
    >
      <Plus className="size-4" /> Nuevo turno
    </button>
  );
}

/** Aviso verde de "listo" (turno creado, cita finalizada…). */
export function HomeNotice() {
  const { notice } = useHomeActions();
  if (!notice) return null;
  return (
    <p className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2 text-sm text-success" aria-live="polite">
      <Check className="size-4" /> {notice}
    </p>
  );
}
