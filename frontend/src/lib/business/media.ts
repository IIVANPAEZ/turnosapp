/** Logo y portada del negocio (bucket público "business-media", carpeta {business_id}/). */

export const MEDIA_BUCKET = "business-media";

export type MediaKind = "logo" | "cover";

/** Tamaño final (la imagen se recorta al centro y se achica en el navegador antes de subir). */
export const MEDIA_SIZE: Record<MediaKind, { width: number; height: number }> = {
  logo: { width: 400, height: 400 },
  cover: { width: 1500, height: 500 },
};

/** Tipos que acepta el bucket (y el servidor antes de subir). */
export const MEDIA_TYPES = ["image/webp", "image/jpeg", "image/png"] as const;
/** Igual que el límite del bucket. */
export const MEDIA_MAX_BYTES = 2 * 1024 * 1024;

/** Dirección pública de una imagen guardada (null si no hay). */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/${path}`;
}
