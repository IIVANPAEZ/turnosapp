"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BusinessCover, BusinessLogo } from "@/components/public/business-hero";
import { MEDIA_SIZE, mediaUrl, type MediaKind } from "@/lib/business/media";
import { removeBusinessMedia, uploadBusinessMedia } from "@/lib/business/media-actions";
import { resizeImage } from "@/lib/business/resize-image";

type MediaEditorProps = {
  name: string;
  logoPath: string | null;
  coverPath: string | null;
  disabled?: boolean;
};

/**
 * Logo y portada de la página de reservas, con vista previa del encabezado tal como lo ven los clientes.
 * Se guardan al subir (no esperan al "Guardar" del formulario).
 */
export function MediaEditor({ name, logoPath, coverPath, disabled }: MediaEditorProps) {
  const router = useRouter();
  const [paths, setPaths] = useState({ logo: logoPath, cover: coverPath });
  const [busy, setBusy] = useState<MediaKind | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [, startTransition] = useTransition();
  const inputs = { logo: useRef<HTMLInputElement>(null), cover: useRef<HTMLInputElement>(null) };

  const upload = (kind: MediaKind, file: File | undefined) => {
    if (!file) return;
    setMessage(null);
    setBusy(kind);
    startTransition(async () => {
      try {
        const { width, height } = MEDIA_SIZE[kind];
        const blob = await resizeImage(file, width, height);
        const form = new FormData();
        form.set("kind", kind);
        form.set("file", new File([blob], `${kind}.${blob.type === "image/webp" ? "webp" : "jpg"}`, { type: blob.type }));
        const result = await uploadBusinessMedia(form);
        if (result.ok) {
          setPaths((p) => ({ ...p, [kind]: result.path }));
          setMessage({ ok: true, text: result.message });
          router.refresh();
        } else setMessage({ ok: false, text: result.error });
      } catch (e) {
        setMessage({ ok: false, text: e instanceof Error ? e.message : "No pudimos subir la imagen." });
      } finally {
        setBusy(null);
        const input = inputs[kind].current;
        if (input) input.value = "";
      }
    });
  };

  const remove = (kind: MediaKind) => {
    setMessage(null);
    setBusy(kind);
    startTransition(async () => {
      const result = await removeBusinessMedia(kind);
      if (result.ok) {
        setPaths((p) => ({ ...p, [kind]: null }));
        setMessage({ ok: true, text: result.message });
        router.refresh();
      } else setMessage({ ok: false, text: result.error });
      setBusy(null);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Vista previa: así se ve arriba de tu página de reservas. */}
      <div className="overflow-hidden rounded-xl ring-1 ring-border" aria-label="Vista previa del encabezado">
        <BusinessCover name={name} coverUrl={mediaUrl(paths.cover)} className="aspect-[3/1]" />
        <div className="flex items-end gap-3 bg-card px-4 pb-3">
          <BusinessLogo name={name} logoUrl={mediaUrl(paths.logo)} className="-mt-8 size-16 text-2xl" />
          <p className="min-w-0 truncate pb-1 font-semibold">{name}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <MediaRow
          title="Logo"
          hint="Cuadrado o redondo. Se recorta en círculo."
          has={!!paths.logo}
          busy={busy === "logo"}
          disabled={disabled || busy !== null}
          onPick={() => inputs.logo.current?.click()}
          onRemove={() => remove("logo")}
        />
        <MediaRow
          title="Portada"
          hint="Horizontal, como en las redes (3 a 1)."
          has={!!paths.cover}
          busy={busy === "cover"}
          disabled={disabled || busy !== null}
          onPick={() => inputs.cover.current?.click()}
          onRemove={() => remove("cover")}
        />
      </div>

      {(["logo", "cover"] as const).map((kind) => (
        <input
          key={kind}
          ref={inputs[kind]}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-label={kind === "logo" ? "Archivo del logo" : "Archivo de la portada"}
          onChange={(e) => upload(kind, e.target.files?.[0])}
        />
      ))}

      {message && (
        <p
          aria-live="polite"
          className={
            message.ok
              ? "flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2 text-sm text-success"
              : "rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
          }
        >
          {message.ok && <Check className="size-4" />} {message.text}
        </p>
      )}
    </div>
  );
}

function MediaRow({
  title,
  hint,
  has,
  busy,
  disabled,
  onPick,
  onRemove,
}: {
  title: string;
  hint: string;
  has: boolean;
  busy: boolean;
  disabled?: boolean;
  onPick: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-inset/60 p-3">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onPick} disabled={disabled} className="bg-card">
          {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />}
          {has ? `Cambiar ${title.toLowerCase()}` : `Subir ${title.toLowerCase()}`}
        </Button>
        {has && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRemove}
            disabled={disabled}
            aria-label={`Quitar ${title.toLowerCase()}`}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 /> Quitar
          </Button>
        )}
      </div>
    </div>
  );
}
