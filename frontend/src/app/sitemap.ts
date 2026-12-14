import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { SITE_URL } from "@/lib/config";
import { createAdminClient } from "@/lib/supabase/admin";

/** Negocios de prueba: no van al sitemap (Google no los muestra). Sumá acá cualquier otro de prueba. */
const TEST_SLUGS = ["ivan-test", "ivan-dev"];

/** Negocios con reservas online activas: su página pública va al sitemap. Se recalcula cada pocas horas. */
async function publicBusinesses(): Promise<{ slug: string; updatedAt: string }[]> {
  "use cache";
  cacheLife("hours");
  const supabase = createAdminClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("businesses")
    .select("slug, updated_at")
    .eq("booking_enabled", true)
    .not("slug", "in", `(${TEST_SLUGS.join(",")})`);
  // Si Supabase falla, el sitemap sale igual con las páginas fijas.
  if (error || !data) return [];
  return data.map((b) => ({ slug: b.slug, updatedAt: b.updated_at }));
}

/** sitemap.xml: la landing, el acceso y la página de reservas de cada negocio activo. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const businesses = await publicBusinesses();
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/login`, changeFrequency: "yearly", priority: 0.3 },
    ...businesses.map((b) => ({
      url: `${SITE_URL}/${b.slug}`,
      lastModified: new Date(b.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
