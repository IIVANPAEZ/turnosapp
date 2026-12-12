"use client";

import { createContext, useContext } from "react";
import { NO_CUSTOM_TEMPLATES, type MessageTemplates } from "@/lib/whatsapp";
import { planFeatures, type PlanFeatures } from "@/lib/plans";

/**
 * Mensajes de WhatsApp propios del negocio (Configuración → Recordatorio) y lo que incluye su plan.
 * Lo envuelven las pantallas del panel que arman mensajes o finalizan turnos (Inicio y Agenda).
 */
const MessageTemplatesContext = createContext<MessageTemplates>(NO_CUSTOM_TEMPLATES);
const PlanFeaturesContext = createContext<PlanFeatures>(planFeatures("profesional"));

export function MessageTemplatesProvider({
  templates,
  features,
  children,
}: {
  templates: MessageTemplates;
  features: PlanFeatures;
  children: React.ReactNode;
}) {
  return (
    <MessageTemplatesContext value={templates}>
      <PlanFeaturesContext value={features}>{children}</PlanFeaturesContext>
    </MessageTemplatesContext>
  );
}

export function useMessageTemplates(): MessageTemplates {
  return useContext(MessageTemplatesContext);
}

/** Lo que incluye el plan del negocio (cobros, historial…). */
export function usePlanFeatures(): PlanFeatures {
  return useContext(PlanFeaturesContext);
}
