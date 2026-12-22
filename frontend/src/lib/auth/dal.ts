import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import type { MessageTemplates } from "@/lib/whatsapp";
import { accessInfo, parseBilling, planFeatures, type AccessInfo, type Billing } from "@/lib/plans";

/**
 * Data Access Layer: único lugar donde el servidor resuelve "quién es el
 * usuario" y "cuál es su negocio". Las páginas y Server Actions del panel
 * deben pasar por acá (no confiar solo en el proxy).
 *
 * Con cacheComponents activo, quien llame a estas funciones tiene que estar
 * dentro de un <Suspense> (leen cookies del request).
 */

export type CurrentUser = {
  id: string;
  email: string | null;
};

type BusinessCategory = Database["public"]["Enums"]["business_category"];
type MemberRole = Database["public"]["Enums"]["member_role"];

export type CurrentBusiness = {
  business: {
    id: string;
    name: string;
    slug: string;
    category: BusinessCategory;
    timezone: string;
    currency: string;
    /** Plan del negocio (lo cambia TurnoPy al confirmar un pago, en /admin). */
    plan: Database["public"]["Enums"]["business_plan"];
    /** Prueba gratis / vencimiento (businesses.access_until y last_paid_at; los cambia TurnoPy en /admin). */
    access: AccessInfo;
    /** Plan pago que eligió y espera la confirmación del pago (null = nada pendiente). */
    requestedPlan: Database["public"]["Enums"]["business_plan"] | null;
    /** Cómo pagó el plan vigente (null = nunca pagó). */
    billing: Billing | null;
    /** Cómo quiere pagar el plan pedido (mensual si no pidió nada). */
    requestedBilling: Billing;
  };
  member: {
    id: string;
    role: MemberRole;
    displayName: string;
    color: string;
  };
};

/** Usuario con sesión válida, o null. Se resuelve una sola vez por request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Datos del usuario: siempre de la visita actual (nunca en una precarga ni en caché).
  // Además, verificar la sesión usa la hora actual (vencimiento del token).
  await connection();
  const supabase = await createClient();
  // getClaims() verifica la firma del JWT (no confía ciegamente en la cookie).
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;

  return {
    id: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
  };
});

/** Igual que getCurrentUser, pero redirige a /login si no hay sesión. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export type CurrentProfile = {
  fullName: string | null;
  phone: string | null;
  /** Usuario para ingresar (null = solo con el email). */
  username: string | null;
};

/** Perfil (nombre y celular) del usuario actual, o null. */
export const getCurrentProfile = cache(async (): Promise<CurrentProfile | null> => {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name, phone, username")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new Error(`No se pudo leer el perfil: ${error.message}`);
  return data ? { fullName: data.full_name, phone: data.phone, username: data.username } : null;
});

/** Negocio del usuario actual (MVP: uno solo) y su rol en él, o null. */
export const getCurrentBusiness = cache(async (): Promise<CurrentBusiness | null> => {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("business_members")
    .select(
      "id, role, display_name, color, business:businesses (id, name, slug, category, timezone, currency, plan, access_until, last_paid_at, requested_plan, billing, requested_billing)",
    )
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw new Error(`No se pudo leer el negocio: ${error.message}`);
  if (!data?.business) return null;

  const { access_until, last_paid_at, requested_plan, billing, requested_billing, ...business } = data.business;
  return {
    business: {
      ...business,
      access: accessInfo(access_until, last_paid_at),
      requestedPlan: requested_plan,
      billing: billing == null ? null : parseBilling(billing),
      requestedBilling: parseBilling(requested_billing),
    },
    member: {
      id: data.id,
      role: data.role,
      displayName: data.display_name,
      color: data.color,
    },
  };
});

export type BusinessSettings = {
  id: string;
  name: string;
  slug: string;
  category: BusinessCategory;
  description: string | null;
  whatsapp: string | null;
  address: string | null;
  /** Link de Google Maps del local ("Cómo llegar" en la página de reservas). */
  mapsUrl: string | null;
  /** Logo y portada de la página de reservas (bucket business-media). */
  logoPath: string | null;
  coverPath: string | null;
  /** Redes (solo el nombre de usuario; el link lo arma la app). */
  instagram: string | null;
  tiktok: string | null;
  facebook: string | null;
  city: string | null;
  bookingEnabled: boolean;
  bookingMinNotice: number;
  bookingMaxDays: number;
  bookingAutoConfirm: boolean;
  /** Primera vez que alguien del negocio copió o compartió el link (Primeros pasos). */
  bookingLinkSharedAt: string | null;
  /** Hasta cuántas horas antes el cliente puede cancelar o cambiar desde su link (2, 12 o 24). */
  clientChangeMinHours: number;
  /** Mensajes de WhatsApp propios (null = el texto de TurnoPy). */
  messageTemplates: MessageTemplates;
};

/** Datos editables del negocio actual (pantalla de Configuración). */
export const getBusinessSettings = cache(async (): Promise<BusinessSettings | null> => {
  const current = await getCurrentBusiness();
  if (!current) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("businesses")
    .select(
      "id, name, slug, category, description, whatsapp, address, city, maps_url, logo_path, cover_path, instagram, tiktok, facebook, booking_enabled, booking_min_notice_minutes, booking_max_days, booking_auto_confirm, booking_link_shared_at, client_change_min_hours, message_confirmation, message_reminder, message_rescheduled, message_cancelled",
    )
    .eq("id", current.business.id)
    .single();

  if (error) throw new Error(`No se pudo leer el negocio: ${error.message}`);
  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    category: data.category,
    description: data.description,
    whatsapp: data.whatsapp,
    address: data.address,
    mapsUrl: data.maps_url,
    logoPath: data.logo_path,
    coverPath: data.cover_path,
    instagram: data.instagram,
    tiktok: data.tiktok,
    facebook: data.facebook,
    city: data.city,
    bookingEnabled: data.booking_enabled,
    bookingMinNotice: data.booking_min_notice_minutes,
    bookingMaxDays: data.booking_max_days,
    bookingAutoConfirm: data.booking_auto_confirm,
    bookingLinkSharedAt: data.booking_link_shared_at,
    clientChangeMinHours: data.client_change_min_hours,
    // Solo el recordatorio se personaliza, y solo en Profesional/Empresa; el resto, el texto de TurnoPy.
    messageTemplates: {
      confirmation: null,
      reminder: planFeatures(current.business.plan).customMessages ? data.message_reminder : null,
      rescheduled: null,
      cancelled: null,
    },
  };
});

export type BusinessMember = {
  id: string;
  userId: string | null;
  role: MemberRole;
  displayName: string;
  color: string;
  isBookable: boolean;
};

/** Profesionales activos del negocio del usuario actual (dueño primero). */
export const getBusinessMembers = cache(async (): Promise<BusinessMember[]> => {
  const current = await getCurrentBusiness();
  if (!current) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("business_members")
    .select("id, user_id, role, display_name, color, is_bookable, created_at")
    .eq("business_id", current.business.id)
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  if (error) throw new Error(`No se pudo leer el equipo: ${error.message}`);

  const roleOrder: Record<MemberRole, number> = { owner: 0, admin: 1, staff: 2 };
  return data
    .map((m) => ({
      id: m.id,
      userId: m.user_id,
      role: m.role,
      displayName: m.display_name,
      color: m.color,
      isBookable: m.is_bookable,
    }))
    .sort((a, b) => roleOrder[a.role] - roleOrder[b.role]);
});

/**
 * Para páginas del panel: exige sesión, negocio y acceso vigente.
 * Sin sesión → /login · sin negocio → /onboarding · prueba o plan vencido → /plan.
 */
export async function requireBusiness(): Promise<CurrentBusiness & { user: CurrentUser }> {
  const user = await requireUser();
  const current = await getCurrentBusiness();
  if (!current) redirect("/onboarding");
  requireAccess(current);
  return { ...current, user };
}

/** Para Server Actions y páginas del panel: con la prueba o el plan vencido, manda a elegir plan. */
export function requireAccess(current: CurrentBusiness): void {
  if (current.business.access.expired) redirect("/plan");
}

/** ¿El usuario actual administra TurnoPy? (muestra "Administración" en su menú; /admin igual lo verifica en la base). */
export const isPlatformAdmin = cache(async (): Promise<boolean> => {
  const user = await getCurrentUser();
  if (!user) return false;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_platform_admin");
  if (error) {
    console.error("[admin] is_platform_admin:", error.code, error.message);
    return false;
  }
  return data === true;
});
