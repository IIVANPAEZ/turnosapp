"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarPlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { getClientDetail, updateClient, type ClientDetail } from "@/lib/clients/actions";
import { CLIENT_NOTES_MAX } from "@/lib/clients/schemas";
import {
  ClientNote,
  clientStats,
  ContactActions,
  dayLabel,
  firstNameOf,
  splitAppointments,
  UpcomingItem,
  VisitNote,
} from "./client-bits";
import { NewAppointmentForm, type ServiceOption } from "../agenda/new-appointment-form";
import { dayMonth, monthYear } from "./dates";

type ClientPanelProps = {
  clientId: string;
  today: string;
  services: ServiceOption[];
  onNotice: (message: string) => void;
  onClose: () => void;
  /** "book" / "edit": abre directo en "Nuevo turno" o en "Editar" (botones de la fila en la lista). */
  initialMode?: "view" | "book" | "edit";
  /**
   * Sin ficha (Básico: la ficha es del Profesional): solo el formulario pedido;
   * al guardar o cancelar se cierra en vez de volver a la ficha.
   */
  formOnly?: boolean;
};

type Mode = "view" | "edit" | "book";

/** Ficha del cliente: datos, contacto, próximos turnos e historial. */
export function ClientPanel({
  clientId,
  today,
  services,
  onNotice,
  onClose,
  initialMode = "view",
  formOnly = false,
}: ClientPanelProps) {
  const [detail, setDetail] = useState<ClientDetail | null | undefined>(undefined);
  const [mode, setMode] = useState<Mode>(formOnly && initialMode === "view" ? "edit" : initialMode);

  const load = useCallback(async () => {
    const d = await getClientDetail(clientId);
    setDetail(d);
  }, [clientId]);

  useEffect(() => {
    let alive = true;
    getClientDetail(clientId).then((d) => alive && setDetail(d));
    return () => {
      alive = false;
    };
  }, [clientId]);

  if (detail === undefined) return <PanelSkeleton />;
  if (detail === null) {
    return (
      <div className="flex flex-col gap-2 p-6">
        <SheetTitle>No encontramos este cliente</SheetTitle>
        <SheetDescription>Puede que el link esté mal o que el cliente sea de otro negocio.</SheetDescription>
      </div>
    );
  }

  if (mode === "book") {
    return (
      <>
        <SheetHeader className="px-5 pt-5 pb-4">
          <SheetTitle className="text-lg">Nuevo turno</SheetTitle>
          <SheetDescription>Para {detail.name}.</SheetDescription>
        </SheetHeader>
        <NewAppointmentForm
          services={services}
          initialDate={today}
          initialClient={{ id: detail.id, name: detail.name, phone: detail.phone }}
          today={today}
          onCancel={() => (formOnly ? onClose() : setMode("view"))}
          onDone={(_id, message) => {
            onNotice(message);
            if (formOnly) return onClose();
            setMode("view");
            void load();
          }}
        />
      </>
    );
  }

  const { upcoming, history } = splitAppointments(detail, today);
  const lastVisit = history.find((a) => a.status === "completed") ?? null;
  const firstName = firstNameOf(detail.name);
  const pro = !detail.historyUpgradeHref;
  const stats = clientStats(detail);
  const summary = [
    `${stats.visits} visita${stats.visits === 1 ? "" : "s"}`,
    stats.noShows ? `no vino ${stats.noShows}` : null,
    stats.lastVisit ? `última ${dayMonth(stats.lastVisit, today)}` : null,
  ].filter(Boolean);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SheetHeader className="gap-1 px-5 pt-5 pb-4">
        <SheetTitle className="truncate pr-8 text-xl font-semibold">{detail.name}</SheetTitle>
        <SheetDescription className="tabular-nums">
          {detail.phone ?? "Sin celular"} · Cliente desde {monthYear(detail.since)}
        </SheetDescription>
        {mode === "view" && pro && <p className="text-sm text-secondary-foreground">{summary.join(" · ")}</p>}
      </SheetHeader>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 pb-5">
        {mode === "edit" ? (
          <EditClient
            detail={detail}
            backLabel={formOnly ? "Cancelar" : "Volver"}
            onCancel={() => (formOnly ? onClose() : setMode("view"))}
            onSaved={(message) => {
              onNotice(message);
              if (formOnly) return onClose();
              setMode("view");
              void load();
            }}
          />
        ) : (
          <>
            <ContactActions detail={detail} onEdit={() => setMode("edit")} />

            <ClientNote
              key={detail.notes ?? ""}
              detail={detail}
              onSaved={(message) => {
                onNotice(message);
                void load();
              }}
              className="border-t pt-4"
            />

            {/* Última visita y qué se hizo: lo que se mira cuando el cliente vuelve. */}
            {pro && lastVisit && (
              <section className="flex flex-col gap-1 border-t pt-4" aria-label="Última visita">
                <h3 className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Última visita</h3>
                <p className="text-sm">
                  <span className="font-medium">{dayLabel(lastVisit.date, today)}</span>
                  <span className="text-muted-foreground"> · {lastVisit.serviceName}{lastVisit.memberName && ` · ${lastVisit.memberName}`}</span>
                </p>
                <VisitNote
                  a={lastVisit}
                  onSaved={(message) => {
                    onNotice(message);
                    void load();
                  }}
                />
              </section>
            )}

            <section className="flex flex-col border-t pt-4" aria-label="Próximos turnos">
              <h3 className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Próximos turnos</h3>
              {upcoming.length ? (
                <ul className="divide-y">
                  {upcoming.slice(0, 4).map((a) => (
                    <UpcomingItem key={a.id} a={a} today={today} />
                  ))}
                </ul>
              ) : (
                <p className="pt-1.5 text-sm text-muted-foreground">No tiene turnos por venir.</p>
              )}
              {upcoming.length > 4 && <p className="pt-1 text-xs text-faint">y {upcoming.length - 4} más en la ficha completa.</p>}
            </section>
          </>
        )}
      </div>

      {mode === "view" && (
        <div className="flex flex-col-reverse gap-2 border-t p-4 sm:flex-row">
          {pro && (
            <Button
              variant="outline"
              className="sm:flex-1"
              render={<Link href={`/dashboard/clientes/ficha?id=${detail.id}`} />}
              nativeButton={false}
            >
              Ver ficha completa <ArrowRight />
            </Button>
          )}
          <Button className="sm:flex-1" onClick={() => setMode("book")} disabled={!services.length}>
            <CalendarPlus /> Nuevo turno para {firstName}
          </Button>
        </div>
      )}
    </div>
  );
}

export function EditClient({
  detail,
  backLabel,
  onCancel,
  onSaved,
}: {
  detail: ClientDetail;
  backLabel: string;
  onCancel: () => void;
  onSaved: (message: string) => void;
}) {
  const [name, setName] = useState(detail.name);
  const [phone, setPhone] = useState(detail.phone ?? "");
  const [notes, setNotes] = useState(detail.notes ?? "");
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await updateClient({ id: detail.id, name, phone, notes });
      if (result.ok) onSaved(result.message);
      else setError({ field: result.field, message: result.error });
    });
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-5">
      <button
        type="button"
        onClick={onCancel}
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> {backLabel}
      </button>
      <FieldGroup>
        <Field data-invalid={error?.field === "name"}>
          <FieldLabel htmlFor="client-name">Nombre y apellido</FieldLabel>
          <Input id="client-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
          {error?.field === "name" && <FieldError>{error.message}</FieldError>}
        </Field>
        <Field data-invalid={error?.field === "phone"}>
          <FieldLabel htmlFor="client-phone">Celular</FieldLabel>
          <Input
            id="client-phone"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0981 123 456"
            maxLength={30}
          />
          {error?.field === "phone" && <FieldError>{error.message}</FieldError>}
        </Field>
        <Field data-invalid={error?.field === "notes"}>
          <div className="flex items-baseline justify-between gap-3">
            <FieldLabel htmlFor="client-notes">
              Para tener en cuenta <span className="font-normal text-muted-foreground">(opcional)</span>
            </FieldLabel>
            <span className={cn("text-xs font-mono tabular", notes.length > CLIENT_NOTES_MAX ? "text-destructive" : "text-faint")}>
              {notes.length}/{CLIENT_NOTES_MAX}
            </span>
          </div>
          <Textarea
            id="client-notes"
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej.: Prefiere la tarde. Alérgico a la penicilina."
          />
          {error?.field === "notes" ? (
            <FieldError>{error.message}</FieldError>
          ) : (
            <FieldDescription>Lo que vale siempre para este cliente. Solo lo ve tu equipo.</FieldDescription>
          )}
        </Field>
      </FieldGroup>
      {error && !error.field && <p className="text-sm text-destructive">{error.message}</p>}
      <div className="flex gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" className="flex-1" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          Guardar cambios
        </Button>
      </div>
    </form>
  );
}

function PanelSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-5 p-5" aria-busy="true">
      <SheetTitle className="sr-only">Cargando cliente</SheetTitle>
      <div className="flex flex-col gap-2">
        <div className="h-6 w-44 rounded bg-raised" />
        <div className="h-4 w-60 rounded bg-raised/60" />
      </div>
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-8 w-24 rounded-lg bg-inset" />
        ))}
      </div>
      <div className="h-16 rounded-lg bg-inset" />
      <div className="h-28 rounded-lg bg-inset" />
    </div>
  );
}
