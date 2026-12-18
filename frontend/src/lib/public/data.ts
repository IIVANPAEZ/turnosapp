import "server-only";

import { cache } from "react";
import { connection } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import type { BusinessCategory } from "@/lib/business/schemas";
import { mediaUrl } from "@/lib/business/media";
import type { HoursData } from "@/lib/public/opening-hours";
import type { PriceType } from "@/lib/services/schemas";

export type PublicBusiness = {
  name: string;
  slug: string;
  category: BusinessCategory;
  description: string | null;
  city: string | null;
  address: string | null;
  mapsUrl: string | null;
  whatsapp: string | null;
  timezone: string;
  bookingEnabled: boolean;
  maxDays: number;
  logoUrl: string | null;
  coverUrl: string | null;
  /** Redes: solo el nombre de usuario (el link lo arma la página). */
  socials: { instagram: string | null; tiktok: string | null; facebook: string | null };
};

export type PublicService = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  price: number;
  priceType: PriceType;
};

/** Datos públicos del negocio (o null si el link no existe). */
export const getPublicBusiness = cache(async (slug: string): Promise<PublicBusiness | null> => {
  // Siempre datos frescos de la visita (si el negocio pausa las reservas, se ve al instante).
  await connection();
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("public_business", { p_slug: slug });
  // Un error de conexión NO es "el link no existe": se muestra la pantalla de error (con Reintentar).
  if (error) throw new Error(`public_business: ${error.code} ${error.message}`);
  const b = data?.[0];
  if (!b) return null;
  return {
    name: b.name,
    slug: b.slug,
    category: b.category,
    description: b.description,
    city: b.city,
    address: b.address,
    mapsUrl: b.maps_url,
    whatsapp: b.whatsapp,
    timezone: b.timezone,
    bookingEnabled: b.booking_enabled,
    maxDays: b.booking_max_days,
    logoUrl: mediaUrl(b.logo_path),
    coverUrl: mediaUrl(b.cover_path),
    socials: { instagram: b.instagram, tiktok: b.tiktok, facebook: b.facebook },
  };
});

/** Servicios activos del negocio. */
export const getPublicServices = cache(async (slug: string): Promise<PublicService[]> => {
  await connection();
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("public_services", { p_slug: slug });
  // Si falla, mejor "Algo salió mal · Reintentar" que "Todavía no hay servicios".
  if (error) throw new Error(`public_services: ${error.code} ${error.message}`);
  return (data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    durationMinutes: s.duration_minutes,
    price: s.price,
    priceType: s.price_type,
  }));
});

/** Horario de atención (franjas semanales + días cerrados). Vacío si no hay horarios cargados. */
export const getPublicHours = cache(async (slug: string): Promise<HoursData> => {
  await connection();
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("public_business_hours", { p_slug: slug });
  // El horario es un dato de más: si falla, la página se ve igual (sin "Abierto ahora").
  if (error) {
    console.error("[horario] public_business_hours:", error.code, error.message);
    return { hours: [], closed: [] };
  }
  const value = (data ?? {}) as Partial<HoursData>;
  return { hours: value.hours ?? [], closed: value.closed ?? [] };
});
