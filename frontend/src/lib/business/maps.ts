/**
 * Links de Google Maps que se aceptan como ubicación del negocio (mismo patrón que el CHECK
 * businesses_maps_url_google de la base): así nadie pone un link cualquiera en su página.
 */
export const GOOGLE_MAPS_URL_RE =
  /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)([/?]|$)/;

/** Limpia lo que pegó el negocio: al compartir desde el celular a veces viene con texto antes del link. */
export function extractMapsUrl(value: string): string {
  const match = /https:\/\/\S+/.exec(value.trim());
  return match ? match[0] : value.trim();
}

export type MapPoint = { lat: number; lng: number };

/**
 * Punto exacto de un link largo de Google Maps:
 * el del lugar (!3d…!4d…) si está; si no, el centro de la vista (@lat,lng) o ?q=lat,lng.
 */
export function pointFromMapsUrl(url: string): MapPoint | null {
  let decoded = url;
  try {
    decoded = decodeURIComponent(url);
  } catch {
    // link mal codificado: se lee tal cual
  }
  const patterns = [/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/, /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/, /[?&](?:q|query|ll)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/];
  for (const re of patterns) {
    const m = re.exec(decoded);
    if (!m) continue;
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
  }
  return null;
}

/** Mapa para insertar en la página (modo "embed" de Google, sin clave). */
export function mapEmbedUrl({ lat, lng }: MapPoint): string {
  return `https://maps.google.com/maps?q=${lat},${lng}&z=16&hl=es&output=embed`;
}
