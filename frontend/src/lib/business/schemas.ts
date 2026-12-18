import { z } from "zod";
import { extractMapsUrl, GOOGLE_MAPS_URL_RE } from "./maps";
import { parseSocialUser, SOCIALS, type SocialKey } from "./socials";
import type { Database } from "@/lib/supabase/database.types";
import { TEMPLATE_MAX } from "@/lib/whatsapp";
import { slugProblem } from "./slug";

export type BusinessCategory = Database["public"]["Enums"]["business_category"];

/** Rubros en el orden y con los textos que ve el usuario. */
export const BUSINESS_CATEGORIES = [
  { value: "beauty", label: "Belleza y estética", hint: "Peluquería, barbería, uñas, estética" },
  { value: "health", label: "Salud", hint: "Odontología, kinesiología, nutrición" },
  { value: "wellness", label: "Bienestar y deporte", hint: "Masajes, yoga, entrenador personal" },
  { value: "education", label: "Clases y educación", hint: "Profesor particular, idiomas, música" },
  { value: "professional", label: "Servicios profesionales", hint: "Abogado, contador, psicólogo, asesor" },
  { value: "pets", label: "Mascotas", hint: "Peluquería canina, veterinaria" },
  { value: "automotive", label: "Autos y técnicos", hint: "Lavadero, mecánica, service técnico" },
  { value: "tattoo", label: "Tatuajes y arte", hint: "Tatuajes, piercing, maquillaje artístico" },
  { value: "other", label: "Otro", hint: "Cualquier negocio con turnos" },
] as const satisfies ReadonlyArray<{ value: BusinessCategory; label: string; hint: string }>;

/**
 * Rubros que se ofrecen al elegir (por ahora solo estos y "Otro"). Los demás siguen siendo válidos
 * en la base: si alguien los necesita, se vuelven a sumar acá.
 */
export const OFFERED_CATEGORIES: readonly BusinessCategory[] = ["beauty", "health", "professional", "tattoo", "other"];

const categoryValues = BUSINESS_CATEGORIES.map((c) => c.value) as [BusinessCategory, ...BusinessCategory[]];

export const DESCRIPTION_MAX = 300;

const optionalText = (max: number) =>
  z.string().trim().max(max, { error: `Máximo ${max} caracteres` });

// --- Campos reutilizables (onboarding y configuración) ---

const nameField = z
  .string()
  .trim()
  .min(2, { error: "Ingresá el nombre del negocio" })
  .max(80, { error: "Máximo 80 caracteres" });

const categoryField = z.enum(categoryValues, { error: "Elegí un rubro" });

const slugField = z
  .string()
  .trim()
  .toLowerCase()
  .superRefine((value, ctx) => {
    const problem = slugProblem(value);
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  });

const whatsappField = optionalText(30).regex(/^[0-9+\s()-]*$/, {
  error: "Solo números, espacios y + ( ) -",
});

// --- Formularios ---

export const onboardingSchema = z.object({
  name: nameField,
  category: categoryField,
  slug: slugField,
  whatsapp: whatsappField,
  city: optionalText(80),
  // Solo si la cuenta no tiene nombre (las crea TurnoPy desde Supabase, sin nombre): se guarda en el perfil.
  ownerName: optionalText(80),
});

/** Reservas online: anticipación mínima (en minutos) que se puede elegir. */
export const MIN_NOTICE_OPTIONS = [
  { value: 0, label: "Sin mínimo" },
  { value: 30, label: "30 min" },
  { value: 60, label: "1 h" },
  { value: 120, label: "2 h" },
  { value: 240, label: "4 h" },
  { value: 720, label: "12 h" },
  { value: 1440, label: "1 día" },
  { value: 2880, label: "2 días" },
] as const;

/** Reservas online: hasta cuántos días adelante se puede reservar. */
export const MAX_DAYS_OPTIONS = [
  { value: 7, label: "1 semana" },
  { value: 14, label: "2 semanas" },
  { value: 30, label: "30 días" },
  { value: 60, label: "60 días" },
  { value: 90, label: "90 días" },
  { value: 180, label: "6 meses" },
] as const;

/** Link "Mi turno": hasta cuántas horas antes el cliente puede cancelar o cambiar (CHECK de la base). */
export const CLIENT_CHANGE_OPTIONS = [
  { value: 2, label: "Hasta 2 h antes" },
  { value: 12, label: "Hasta 12 h antes" },
  { value: 24, label: "Hasta 1 día antes" },
] as const;

const templateField = optionalText(TEMPLATE_MAX);

function socialField(key: SocialKey) {
  const label = SOCIALS.find((x) => x.key === key)!.label;
  return z
    .string()
    .trim()
    .max(200)
    .refine((v) => parseSocialUser(key, v) !== null, { error: `Escribí tu usuario de ${label} (por ejemplo @tunegocio) o pegá el link de tu perfil.` });
}

export const businessSettingsSchema = z.object({
  name: nameField,
  category: categoryField,
  slug: slugField,
  description: optionalText(DESCRIPTION_MAX),
  whatsapp: whatsappField,
  address: optionalText(160),
  city: optionalText(80),
  mapsUrl: z
    .string()
    .trim()
    .max(500)
    .transform(extractMapsUrl)
    .refine((v) => v === "" || GOOGLE_MAPS_URL_RE.test(v), {
      error: "Pegá el link que te da Google Maps al tocar Compartir.",
    }),
  // Redes: "@usuario", "usuario" o el link del perfil (se guarda solo el usuario).
  instagram: socialField("instagram"),
  tiktok: socialField("tiktok"),
  facebook: socialField("facebook"),
  // Mismos límites que los CHECK de la base.
  bookingEnabled: z.boolean(),
  bookingMinNotice: z.number().int().min(0).max(10080),
  bookingMaxDays: z.number().int().min(1).max(365),
  bookingAutoConfirm: z.boolean(),
  clientChangeMinHours: z.number().refine((v) => CLIENT_CHANGE_OPTIONS.some((o) => o.value === v), {
    error: "Elegí una opción",
  }),
  // Vacío o igual al texto de TurnoPy = se guarda null (sigue al texto de TurnoPy).
  messages: z.object({
    confirmation: templateField,
    reminder: templateField,
    rescheduled: templateField,
    cancelled: templateField,
  }),
});

export type OnboardingInput = z.input<typeof onboardingSchema>;
export type BusinessSettingsInput = z.input<typeof businessSettingsSchema>;
