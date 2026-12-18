import "server-only";

import { cacheLife } from "next/cache";
import { GOOGLE_MAPS_URL_RE, pointFromMapsUrl, type MapPoint } from "@/lib/business/maps";

/**
 * Punto exacto del link de Google Maps del negocio. Los links cortos (maps.app.goo.gl) se siguen
 * hasta el link largo, solo dentro de Google. Se guarda unos días: no se consulta en cada visita.
 * Si algo falla, null (la página se ve igual, sin mapa).
 */
export async function getMapPoint(mapsUrl: string | null): Promise<MapPoint | null> {
  "use cache";
  cacheLife("days");
  if (!mapsUrl || !GOOGLE_MAPS_URL_RE.test(mapsUrl)) return null;

  let url = mapsUrl;
  for (let hop = 0; hop < 4; hop++) {
    const point = pointFromMapsUrl(url);
    if (point) return point;
    try {
      const res = await fetch(url, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(4000) });
      const next = res.headers.get("location");
      await res.body?.cancel();
      if (!next) return null;
      const absolute = new URL(next, url).toString();
      // Solo seguimos links de Google (nunca a otro sitio).
      if (!GOOGLE_MAPS_URL_RE.test(absolute) && !/^https:\/\/(www\.)?google\.[a-z.]+\//.test(absolute)) return null;
      url = absolute;
    } catch (e) {
      console.error("[mapa] no se pudo leer el link:", e instanceof Error ? e.message : e);
      return null;
    }
  }
  return pointFromMapsUrl(url);
}
