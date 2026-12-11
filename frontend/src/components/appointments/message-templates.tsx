"use client";

import { createContext, useContext } from "react";
import { NO_CUSTOM_TEMPLATES, type MessageTemplates } from "@/lib/whatsapp";

/**
 * Mensajes de WhatsApp propios del negocio (Configuración → Mensajes).
 * Lo envuelven las pantallas del panel que arman mensajes (Inicio y Agenda).
 */
const MessageTemplatesContext = createContext<MessageTemplates>(NO_CUSTOM_TEMPLATES);

export function MessageTemplatesProvider({ templates, children }: { templates: MessageTemplates; children: React.ReactNode }) {
  return <MessageTemplatesContext value={templates}>{children}</MessageTemplatesContext>;
}

export function useMessageTemplates(): MessageTemplates {
  return useContext(MessageTemplatesContext);
}
