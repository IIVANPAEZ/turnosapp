import { SITE_URL } from "@/lib/config";
import { addDays, WEEKDAYS_LONG, weekdayOf } from "@/lib/time/zone";

/**
 * Links de WhatsApp con mensaje listo. Se abren en el WhatsApp del profesional:
 * él revisa (y puede editar) el texto antes de enviarlo.
 */

/** "0981 123 456" / "+595 981 123456" / "981123456" → "595981123456" (o null si no parece un celular). */
export function toWhatsAppNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("595")) return digits.length >= 11 ? digits : null;
  if (digits.startsWith("0")) digits = digits.slice(1);
  // Celular paraguayo sin prefijo: 9 dígitos que empiezan con 9.
  if (digits.length === 9 && digits.startsWith("9")) return `595${digits}`;
  // Otros números: se usan tal cual si parecen internacionales.
  return digits.length >= 10 ? digits : null;
}

export function whatsAppLink(phone: string | null | undefined, text: string): string | null {
  const number = toWhatsAppNumber(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : null;
}

/** "hoy" · "mañana" · "el sábado 21" */
export function relativeDay(date: string, today: string): string {
  if (date === today) return "hoy";
  if (date === addDays(today, 1)) return "mañana";
  return `el ${WEEKDAYS_LONG[weekdayOf(date)].toLowerCase()} ${Number(date.slice(8, 10))}`;
}

/** Los 4 mensajes que se le mandan al cliente. */
export type MessageKind = "confirmation" | "reminder" | "rescheduled" | "cancelled";

/** Mensajes propios del negocio (null = el texto de TurnoPy). */
export type MessageTemplates = Record<MessageKind, string | null>;

export const NO_CUSTOM_TEMPLATES: MessageTemplates = {
  confirmation: null,
  reminder: null,
  rescheduled: null,
  cancelled: null,
};

export const TEMPLATE_MAX = 500;

/** Datos que se pueden insertar en un mensaje: {nombre}, {servicio}, {dia}, {hora}, {negocio}. */
export const TEMPLATE_FIELDS = [
  { key: "nombre", label: "Nombre" },
  { key: "servicio", label: "Servicio" },
  { key: "dia", label: "Día" },
  { key: "hora", label: "Hora" },
  { key: "negocio", label: "Negocio" },
] as const;

/** Textos de TurnoPy (los que se usan si el negocio no escribió los suyos). */
export const DEFAULT_TEMPLATES: Record<MessageKind, string> = {
  confirmation:
    "Hola {nombre}, tenés un turno de {servicio} {dia} a las {hora} en {negocio}. ¿Nos confirmás que venís? Si necesitás cancelar o cambiar el horario, avisanos por acá.",
  reminder: "Hola {nombre}, te recuerdo tu turno de {servicio} {dia} a las {hora} en {negocio}.",
  rescheduled: "Hola {nombre}, tu turno de {servicio} pasó a {dia} a las {hora}. Cualquier cosa avisame. {negocio}",
  cancelled:
    "Hola {nombre}, tu turno de {servicio} de {dia} a las {hora} quedó cancelado. Cuando quieras coordinamos otro. {negocio}",
};

/** El cancelado no lleva link: el turno ya no existe. */
export const KIND_HAS_LINK: Record<MessageKind, boolean> = {
  confirmation: true,
  reminder: true,
  rescheduled: true,
  cancelled: false,
};

export type MessageData = {
  clientName: string;
  serviceName: string;
  date: string;
  time: string;
  businessName: string;
  today: string;
  /** Código del link "Mi turno" (si se pasa, el mensaje termina con el link). */
  manageToken?: string | null;
  /** Mensajes propios del negocio. */
  templates?: MessageTemplates;
};

/** Link "Mi turno" del cliente: ahí confirma, cancela o cambia el horario. */
export function clientTurnUrl(token: string): string {
  return `${SITE_URL}/t/${token}`;
}

/** Línea que la app agrega siempre al final (menos en el cancelado). */
export function turnLinkLine(url: string): string {
  return `Confirmá, cambiá o cancelá tu turno acá: ${url}`;
}

const firstName = (name: string) => name.trim().split(/\s+/)[0];

/**
 * Completa una plantilla. {dia} es "hoy" · "mañana" · "el lunes 30", y se
 * contrae con la palabra de antes: "a {dia}" → "al lunes 30", "de {dia}" → "del lunes 30".
 * Lo que no sea un dato conocido queda tal cual.
 */
export function fillTemplate(template: string, d: Omit<MessageData, "templates" | "manageToken">): string {
  const day = relativeDay(d.date, d.today);
  const values: Record<string, string> = {
    nombre: firstName(d.clientName),
    servicio: d.serviceName,
    hora: d.time,
    negocio: d.businessName,
  };
  return template
    .replace(/(?<!\p{L})(a|de|A|De) \{dia\}/gu, (_, prep: string) =>
      day.startsWith("el ") ? `${prep.toLowerCase() === "a" ? "al" : "del"} ${day.slice(3)}` : `${prep} ${day}`,
    )
    .replace(/\{(\p{L}+)\}/gu, (match, key: string) => (key === "dia" ? day : (values[key] ?? match)));
}

function build(kind: MessageKind, d: MessageData): string {
  const custom = d.templates?.[kind]?.trim();
  const text = fillTemplate(custom || DEFAULT_TEMPLATES[kind], d);
  return KIND_HAS_LINK[kind] && d.manageToken ? `${text}\n\n${turnLinkLine(clientTurnUrl(d.manageToken))}` : text;
}

export const messages = {
  /** Le pide al cliente que confirme que va (no le confirma nada). */
  confirmation: (d: MessageData) => build("confirmation", d),
  reminder: (d: MessageData) => build("reminder", d),
  rescheduled: (d: MessageData) => build("rescheduled", d),
  /** Sin link: el turno ya no existe. */
  cancelled: (d: MessageData) => build("cancelled", d),
};
