import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";

/**
 * robots.txt: Google puede leer la landing y las páginas de reserva de cada negocio;
 * lo privado (panel, planes, administración, configuración inicial, link "Mi turno", callbacks de acceso) queda afuera.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/onboarding", "/plan$", "/plan/", "/admin$", "/t/", "/auth/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
