"use server";

import { revalidatePath } from "next/cache";
import { getCurrentBusiness } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET, MEDIA_MAX_BYTES, MEDIA_TYPES, type MediaKind } from "./media";

export type MediaResult = { ok: true; message: string; path: string | null } | { ok: false; error: string };

const COLUMN = { logo: "logo_path", cover: "cover_path" } as const;

/** { logo_path: valor } o { cover_path: valor } (con el tipo exacto de la tabla). */
const columnPatch = (kind: MediaKind, value: string | null) =>
  kind === "logo" ? { logo_path: value } : { cover_path: value };
const LABEL = { logo: "El logo", cover: "La portada" } as const;
const EXT: Record<(typeof MEDIA_TYPES)[number], string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };

async function requireEditor() {
  const current = await getCurrentBusiness();
  if (!current) return null;
  const { role } = current.member;
  return role === "owner" || role === "admin" ? current : null;
}

function parseKind(value: unknown): MediaKind | null {
  return value === "logo" || value === "cover" ? value : null;
}

/** Sube el logo o la portada (ya achicados en el navegador) y borra la imagen anterior. */
export async function uploadBusinessMedia(form: FormData): Promise<MediaResult> {
  const kind = parseKind(form.get("kind"));
  const file = form.get("file");
  if (!kind || !(file instanceof File)) return { ok: false, error: "Elegí una imagen." };
  if (!(MEDIA_TYPES as readonly string[]).includes(file.type)) return { ok: false, error: "La imagen tiene que ser JPG, PNG o WEBP." };
  if (file.size > MEDIA_MAX_BYTES) return { ok: false, error: "La imagen es muy pesada (máximo 2 MB)." };

  const current = await requireEditor();
  if (!current) return { ok: false, error: "Solo el dueño o un admin pueden cambiar las imágenes." };
  const { id, slug } = current.business;
  const supabase = await createClient();

  const path = `${id}/${kind}-${Date.now()}.${EXT[file.type as (typeof MEDIA_TYPES)[number]]}`;
  const { error: upError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (upError) {
    console.error("[media] upload:", upError.message);
    return { ok: false, error: "No pudimos subir la imagen. Probá de nuevo." };
  }

  const { data: before } = await supabase.from("businesses").select("logo_path, cover_path").eq("id", id).single();
  const { error } = await supabase.from("businesses").update(columnPatch(kind, path)).eq("id", id);
  if (error) {
    console.error("[media] update:", error.code, error.message);
    await supabase.storage.from(MEDIA_BUCKET).remove([path]);
    return { ok: false, error: "No pudimos guardar la imagen. Probá de nuevo." };
  }
  const old = before?.[COLUMN[kind]];
  if (old && old !== path) await supabase.storage.from(MEDIA_BUCKET).remove([old]);

  revalidatePath(`/${slug}`);
  revalidatePath("/dashboard/configuracion");
  return { ok: true, message: `${LABEL[kind]} quedó guardad${kind === "logo" ? "o" : "a"}.`, path };
}

/** Quita el logo o la portada (vuelve al diseño predeterminado). */
export async function removeBusinessMedia(kindValue: MediaKind): Promise<MediaResult> {
  const kind = parseKind(kindValue);
  if (!kind) return { ok: false, error: "Imagen inválida." };
  const current = await requireEditor();
  if (!current) return { ok: false, error: "Solo el dueño o un admin pueden cambiar las imágenes." };
  const { id, slug } = current.business;
  const supabase = await createClient();

  const { data: before } = await supabase.from("businesses").select("logo_path, cover_path").eq("id", id).single();
  const { error } = await supabase.from("businesses").update(columnPatch(kind, null)).eq("id", id);
  if (error) {
    console.error("[media] remove:", error.code, error.message);
    return { ok: false, error: "No pudimos quitar la imagen. Probá de nuevo." };
  }
  const old = before?.[COLUMN[kind]];
  if (old) await supabase.storage.from(MEDIA_BUCKET).remove([old]);

  revalidatePath(`/${slug}`);
  revalidatePath("/dashboard/configuracion");
  return { ok: true, message: `${LABEL[kind]} se quitó.`, path: null };
}
