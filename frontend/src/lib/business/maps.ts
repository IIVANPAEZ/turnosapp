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
