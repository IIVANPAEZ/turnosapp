"use client";

import { useState, useTransition } from "react";
import { Globe, Loader2, MessageCircle, Pencil, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { formatPYG } from "@/lib/format";
import { isOpenStatus, STATUS_LABELS, STATUS_STYLES } from "@/lib/appointments/status";
import { updateClient, updateVisitNotes, type ClientAppointment, type ClientDetail } from "@/lib/clients/actions";
import { CLIENT_NOTES_MAX, PAYMENT_METHOD_LABELS, VISIT_NOTES_MAX } from "@/lib/clients/schemas";
import { WEEKDAYS_SHORT, weekdayOf } from "@/lib/time/zone";
import { whatsAppLink } from "@/lib/whatsapp";
import { dayMonth } from "./dates";

/** Piezas compartidas por la vista rápida (modal) y la ficha completa del cliente. */

export function firstNameOf(name: string) {
  return name.trim().split(/\s+/)[0];
}

/** Próximos (por venir, de más cercano a más lejano) e historial (lo demás, de más nuevo a más viejo). */
export function splitAppointments(detail: ClientDetail, today: string) {
  const upcoming = detail.appointments
    .filter((a) => !a.rescheduled && isOpenStatus(a.status) && a.date >= today)
    .reverse();
  const ids = new Set(upcoming.map((a) => a.id));
  return { upcoming, history: detail.appointments.filter((a) => !ids.has(a.id)) };
}

export function clientStats(detail: ClientDetail) {
  const done = detail.appointments.filter((a) => a.status === "completed");
  return {
    visits: done.length,
    noShows: detail.appointments.filter((a) => a.status === "no_show").length,
    paid: detail.appointments.reduce((sum, a) => sum + (a.payment?.amount ?? 0), 0),
    lastVisit: done[0]?.date ?? null,
  };
}

export function dayLabel(date: string, today: string) {
  return date === today ? "Hoy" : `${WEEKDAYS_SHORT[weekdayOf(date)]} ${dayMonth(date, today)}`;
}

export function StatusChip({ a }: { a: ClientAppointment }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        STATUS_STYLES[a.rescheduled ? "rescheduled" : a.status],
      )}
    >
      {a.rescheduled ? "Reprogramado" : STATUS_LABELS[a.status]}
    </span>
  );
}

/** "Cobrado ₲ 60.000 · Efectivo" / "Sin cobrar" (solo turnos finalizados; el Básico no registra cobros). */
export function PaymentLine({ a, payments }: { a: ClientAppointment; payments: boolean }) {
  if (!payments || a.status !== "completed") return null;
  return (
    <span className={cn("text-xs", a.payment ? "text-success" : "text-warning")}>
      {a.payment ? `Cobrado ${formatPYG(a.payment.amount)} · ${PAYMENT_METHOD_LABELS[a.payment.method]}` : "Sin cobrar"}
    </span>
  );
}

/** Un turno por venir, en una línea: día y hora · servicio y profesional · estado. */
export function UpcomingItem({ a, today, compact }: { a: ClientAppointment; today: string; compact?: boolean }) {
  // compact (columna angosta de la ficha): el estado va debajo, junto al profesional.
  return (
    <li className="flex items-center gap-3 py-2.5">
      <div className="w-20 shrink-0">
        <p className="text-sm font-medium">{dayLabel(a.date, today)}</p>
        <p className="text-xs text-muted-foreground tabular-nums">{a.start}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm">
          <span className="truncate">{a.serviceName}</span>
          {a.online && <Globe className="size-3 shrink-0 text-primary" aria-label="Reservado online" />}
        </p>
        {a.notes && <p className="line-clamp-2 text-xs wrap-anywhere text-muted-foreground italic">“{a.notes}”</p>}
        {compact ? (
          <p className="mt-1 flex items-center gap-2">
            <StatusChip a={a} />
            {a.memberName && <span className="truncate text-xs text-faint">{a.memberName}</span>}
          </p>
        ) : (
          a.memberName && <p className="truncate text-xs text-faint">{a.memberName}</p>
        )}
      </div>
      {!compact && <StatusChip a={a} />}
    </li>
  );
}

/** Llamar · WhatsApp · Editar: botones chicos con texto, en una fila. */
export function ContactActions({ detail, onEdit, className }: { detail: ClientDetail; onEdit: () => void; className?: string }) {
  const chat = whatsAppLink(detail.phone, `Hola ${firstNameOf(detail.name)}, `);
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {chat && (
        <Button
          variant="outline"
          size="sm"
          render={<a href={chat} target="_blank" rel="noopener noreferrer" />}
          nativeButton={false}
          className="text-success hover:bg-success-soft hover:text-success"
        >
          <MessageCircle /> WhatsApp
        </Button>
      )}
      {detail.phone && (
        <Button
          variant="outline"
          size="sm"
          render={<a href={`tel:${detail.phone.replace(/[^\d+]/g, "")}`} />}
          nativeButton={false}
          aria-label={`Llamar a ${detail.name}`}
        >
          <Phone /> Llamar
        </Button>
      )}
      <Button variant="outline" size="sm" onClick={onEdit} aria-label="Editar datos">
        <Pencil /> Editar
      </Button>
    </div>
  );
}

/**
 * Texto editable en el lugar (sin ir a un formulario): "Para tener en cuenta" del cliente
 * y "Qué se hizo" de cada visita. Pensado para anotar algo mientras el cliente está en la cita.
 */
function InlineNote({
  label,
  value,
  max,
  addLabel,
  placeholder,
  inputLabel,
  save,
  onSaved,
  tone = "plain",
  className,
}: {
  label: string;
  value: string | null;
  max: number;
  /** Texto del botón cuando no hay nota ("+ Anotar qué se hizo"). */
  addLabel: string;
  placeholder: string;
  inputLabel: string;
  save: (text: string) => Promise<{ ok: true; message: string } | { ok: false; error: string }>;
  onSaved: (message: string) => void;
  /** "visit": la nota de una visita, en un recuadro suave dentro del historial. */
  tone?: "plain" | "visit";
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = await save(text);
      if (result.ok) {
        setEditing(false);
        onSaved(result.message);
      } else setError(result.error);
    });
  };

  if (editing) {
    return (
      <div className={cn("flex flex-col gap-2", className)}>
        <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
        <Textarea autoFocus rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={inputLabel} />
        <div className="flex items-center justify-between gap-2">
          <span className={cn("text-xs tabular-nums", text.length > max ? "text-destructive" : "text-faint")}>
            {text.length}/{max}
          </span>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => {
                setText(value ?? "");
                setError(null);
                setEditing(false);
              }}
            >
              Cancelar
            </Button>
            <Button size="sm" onClick={submit} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Guardar
            </Button>
          </div>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    );
  }

  if (!value) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={cn(
          "w-fit text-left text-sm font-medium text-primary transition-colors hover:underline",
          tone === "plain" && "text-faint hover:text-muted-foreground",
          className,
        )}
      >
        {addLabel}
      </button>
    );
  }

  return (
    <div
      className={cn(
        "group flex items-start gap-3",
        tone === "visit" && "rounded-lg border-l-2 border-primary/40 bg-inset/70 py-2 pr-2 pl-3",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
        <p className="mt-0.5 text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-secondary-foreground">{value}</p>
      </div>
      <button
        type="button"
        onClick={() => setEditing(true)}
        aria-label={`Editar: ${label}`}
        className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-raised hover:text-foreground"
      >
        <Pencil className="size-3.5" />
      </button>
    </div>
  );
}

/** "Para tener en cuenta": lo que vale siempre para este cliente (preferencias, alergias, cómo ubicarlo). */
export function ClientNote({
  detail,
  onSaved,
  className,
}: {
  detail: ClientDetail;
  onSaved: (message: string) => void;
  className?: string;
}) {
  return (
    <section className={className} aria-label="Para tener en cuenta">
      <InlineNote
        label="Para tener en cuenta"
        value={detail.notes}
        max={CLIENT_NOTES_MAX}
        addLabel="+ Agregar algo para tener en cuenta (preferencias, alergias, cómo ubicarlo…)"
        placeholder="Ej.: Prefiere la tarde. Alérgico a la penicilina."
        inputLabel="Escribir para tener en cuenta"
        save={(text) => updateClient({ id: detail.id, name: detail.name, phone: detail.phone ?? "", notes: text })}
        onSaved={() => onSaved("Guardado en “Para tener en cuenta”.")}
      />
    </section>
  );
}

/** "Qué se hizo" en una visita (historial de la ficha). */
export function VisitNote({ a, onSaved }: { a: ClientAppointment; onSaved: (message: string) => void }) {
  // Se anota en las visitas atendidas; si ya había nota (por ejemplo, de un "No vino"), se muestra igual.
  if (!a.visitNotes && a.status !== "completed") return null;
  return (
    <InlineNote
      key={a.visitNotes ?? ""}
      label="Qué se hizo"
      value={a.visitNotes}
      max={VISIT_NOTES_MAX}
      addLabel="+ Anotar qué se hizo"
      placeholder="Ej.: Limpieza completa. Volver en 6 meses para control."
      inputLabel="Escribir qué se hizo"
      save={(text) => updateVisitNotes(a.id, text)}
      onSaved={onSaved}
      tone="visit"
      className="mt-2"
    />
  );
}
