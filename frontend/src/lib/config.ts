/** Nombre del producto (marca). Se usa en títulos, la app instalada y los textos. */
export const APP_NAME = "TurnoPy";

export const DEFAULT_TIMEZONE = "America/Asuncion";
export const DEFAULT_CURRENCY = "PYG";
export const DEFAULT_LOCALE = "es-PY";

/**
 * Dirección pública de la app (NEXT_PUBLIC_SITE_URL en Vercel / .env.local),
 * ej. "https://www.turno-py.com". Si cambia el dominio, se cambia
 * solo la variable.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.turno-py.com").replace(/\/+$/, "");

/** Lo que se muestra antes del link de cada negocio (ej. "www.turno-py.com/salon-ana"). */
export const PUBLIC_SITE_DOMAIN = SITE_URL.replace(/^https?:\/\//, "");

/**
 * WhatsApp de soporte de TurnoPy (planes, cobros y respaldo si no llega el mail de recuperar contraseña).
 * Los mails de la cuenta salen por Resend (SMTP de Supabase) desde no-responder@turno-py.com.
 */
export const SUPPORT_WHATSAPP = "0994898076";

/**
 * ¿Cualquiera puede crearse una cuenta? Sí: el negocio se registra solo, arranca con la prueba
 * gratis y elige su plan (el pago se confirma a mano, ver /plan/pago). Va junto con Supabase:
 * "Allow new users to sign up" y "Confirm email" encendidos. En false, /registro explica cómo
 * pedir la cuenta por WhatsApp.
 */
export const SIGNUP_OPEN = true;
