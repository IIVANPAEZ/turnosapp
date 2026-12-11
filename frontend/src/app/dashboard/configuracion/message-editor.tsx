"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { SITE_URL } from "@/lib/config";
import { addDays } from "@/lib/time/zone";
import {
  DEFAULT_TEMPLATES,
  fillTemplate,
  KIND_HAS_LINK,
  TEMPLATE_FIELDS,
  TEMPLATE_MAX,
  turnLinkLine,
  type MessageKind,
} from "@/lib/whatsapp";

const KINDS: { kind: MessageKind; label: string; when: string }[] = [
  {
    kind: "confirmation",
    label: "Pedir confirmación",
    when: "Al tocar “WhatsApp” en una reserva online por confirmar (en el Inicio).",
  },
  { kind: "reminder", label: "Recordatorio", when: "Al tocar “Enviar recordatorio” en un turno." },
  { kind: "rescheduled", label: "Reprogramado", when: "Después de cambiar un turno de horario." },
  { kind: "cancelled", label: "Cancelado", when: "Después de cancelar un turno." },
];

const KNOWN_FIELDS = new Set<string>(TEMPLATE_FIELDS.map((f) => f.key));

type MessageEditorProps = {
  values: Record<MessageKind, string>;
  onChange: (kind: MessageKind, value: string) => void;
  businessName: string;
  /** "YYYY-MM-DD" de hoy (del servidor), para el ejemplo "mañana". */
  today: string;
  disabled?: boolean;
  errors?: Partial<Record<MessageKind, string | undefined>>;
};

/**
 * Configuración → Mensajes de WhatsApp: un mensaje a la vez, con botones para
 * insertar datos y una vista previa con datos de ejemplo.
 */
export function MessageEditor({ values, onChange, businessName, today, disabled, errors }: MessageEditorProps) {
  const [kind, setKind] = useState<MessageKind>("confirmation");
  const textarea = useRef<HTMLTextAreaElement>(null);
  // Dónde dejar el cursor después de insertar un dato (se aplica al actualizarse el texto).
  const caretAfterInsert = useRef<number | null>(null);
  const current = KINDS.find((k) => k.kind === kind)!;
  const value = values[kind];
  const isDefault = value.trim() === DEFAULT_TEMPLATES[kind] || !value.trim();
  const unknown = [...new Set([...value.matchAll(/\{(\p{L}+)\}/gu)].map((m) => m[1]))].filter((k) => !KNOWN_FIELDS.has(k));
  const error = errors?.[kind];

  useLayoutEffect(() => {
    const caret = caretAfterInsert.current;
    if (caret === null) return;
    caretAfterInsert.current = null;
    textarea.current?.focus();
    textarea.current?.setSelectionRange(caret, caret);
  }, [value]);

  // Inserta {dato} donde está el cursor (o al final).
  const insert = (key: string) => {
    const el = textarea.current;
    const token = `{${key}}`;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const before = value.slice(0, start);
    const spaceBefore = before && !/\s$/.test(before) ? " " : "";
    const next = `${before}${spaceBefore}${token}${value.slice(end)}`;
    caretAfterInsert.current = start + spaceBefore.length + token.length;
    onChange(kind, next);
  };

  const preview = fillTemplate(value.trim() || DEFAULT_TEMPLATES[kind], {
    clientName: "María González",
    serviceName: "Corte",
    date: addDays(today, 1),
    time: "10:30",
    businessName: businessName.trim() || "Tu negocio",
    today,
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Qué mensaje se edita */}
      <div role="tablist" aria-label="Mensaje" className="flex flex-wrap gap-2">
        {KINDS.map((k) => {
          const selected = k.kind === kind;
          const custom = values[k.kind].trim() !== DEFAULT_TEMPLATES[k.kind] && !!values[k.kind].trim();
          return (
            <button
              key={k.kind}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setKind(k.kind)}
              className={cn(
                "flex h-9 items-center gap-2 rounded-lg border px-3 text-sm transition-colors",
                selected
                  ? "border-primary/70 bg-primary-soft font-medium text-primary"
                  : "bg-inset text-muted-foreground hover:border-line-strong hover:text-foreground",
                errors?.[k.kind] && "border-destructive/60",
              )}
            >
              {k.label}
              {custom && <span className="size-1.5 rounded-full bg-primary" aria-label="(personalizado)" />}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm text-muted-foreground">{current.when}</p>
          {!isDefault && !disabled && (
            <button
              type="button"
              onClick={() => onChange(kind, DEFAULT_TEMPLATES[kind])}
              className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <RotateCcw className="size-3.5" /> Usar el texto de TurnoPy
            </button>
          )}
        </div>
        <Textarea
          ref={textarea}
          id={`message-${kind}`}
          aria-label={`Mensaje: ${current.label}`}
          rows={4}
          maxLength={TEMPLATE_MAX + 50}
          value={value}
          disabled={disabled}
          aria-invalid={!!error}
          onChange={(e) => onChange(kind, e.target.value)}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Insertar:</span>
            {TEMPLATE_FIELDS.map((f) => (
              <button
                key={f.key}
                type="button"
                disabled={disabled}
                onClick={() => insert(f.key)}
                className="h-7 rounded-md border bg-inset px-2 font-mono text-xs text-secondary-foreground transition-colors hover:border-line-strong disabled:opacity-50"
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className={cn("text-xs font-mono tabular", value.length > TEMPLATE_MAX ? "text-destructive" : "text-faint")}>
            {value.length}/{TEMPLATE_MAX}
          </span>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {unknown.length > 0 && (
          <p className="text-xs text-warning">
            {unknown.map((k) => `{${k}}`).join(", ")} no {unknown.length === 1 ? "es un dato" : "son datos"} de TurnoPy: se
            envía tal cual. Usá los botones de “Insertar”.
          </p>
        )}
      </div>

      {/* Vista previa */}
      <div className="flex flex-col gap-2 rounded-xl bg-inset p-3">
        <span className="text-xs text-muted-foreground">Así le llega a tu cliente (con datos de ejemplo):</span>
        <div className="max-w-md self-start rounded-xl rounded-tl-sm border border-success/25 bg-success-soft px-3 py-2 text-sm whitespace-pre-line text-foreground">
          {preview}
          {KIND_HAS_LINK[kind] && (
            <span className="mt-2 block text-muted-foreground">
              {turnLinkLine(`${SITE_URL.replace(/^https?:\/\//, "")}/t/…`)}
            </span>
          )}
        </div>
        {KIND_HAS_LINK[kind] && (
          <span className="text-xs text-faint">TurnoPy agrega siempre el link “Mi turno” al final.</span>
        )}
      </div>
    </div>
  );
}
