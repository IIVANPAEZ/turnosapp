"use client";

import { useState } from "react";
import { Download, Smartphone, X } from "lucide-react";
import { APP_NAME } from "@/lib/config";
import { canOfferInstall, dismissInstallCard, isInstallCardDismissed, promptInstall, useInstall } from "./install-store";
import { IosInstallSteps } from "./ios-install-steps";

/**
 * Inicio → "Instalá TurnoPy": botón del navegador en Android y computadora;
 * en iPhone, cómo agregarla desde Compartir. No aparece si ya está instalada.
 * "Ahora no" la esconde 30 días (sigue disponible en el menú de la cuenta).
 */
export function InstallApp() {
  const state = useInstall();
  const [dismissed, setDismissed] = useState(false);

  if (!canOfferInstall(state) || dismissed || isInstallCardDismissed()) return null;

  return (
    <section className="relative flex flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-border sm:p-5">
      <div className="flex items-start gap-3 pr-8">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Smartphone className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold">Instalá {APP_NAME} en tu celular</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">Se abre como una app, desde tu pantalla de inicio.</p>
        </div>
      </div>
      {state.ios && !state.canPrompt ? (
        <IosInstallSteps />
      ) : (
        <button
          type="button"
          onClick={() => void promptInstall()}
          className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-card px-3 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft"
        >
          <Download className="size-4" /> Instalar app
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          dismissInstallCard();
          setDismissed(true);
        }}
        aria-label="Ahora no"
        title="Ahora no (sigue en el menú de tu cuenta)"
        className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-md text-faint transition-colors hover:bg-inset hover:text-foreground"
      >
        <X className="size-4" />
      </button>
    </section>
  );
}
