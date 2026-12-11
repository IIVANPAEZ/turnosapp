"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Check, Loader2, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { HomeList, HomeSection } from "./home-section";
import type { PendingOnline as Item } from "@/lib/agenda/data";
import { setAppointmentStatus } from "@/lib/agenda/actions";
import { shortDayLabel } from "@/lib/time/zone";
import { messages, whatsAppLink } from "@/lib/whatsapp";
import { useMessageTemplates } from "@/components/appointments/message-templates";
import { agendaHref } from "./agenda/agenda-toolbar";

type PendingOnlineProps = {
  items: Item[];
  total: number;
  businessName: string;
  today: string;
};

/**
 * Inicio → "Reservas online por confirmar": dos acciones separadas, sin ir a la agenda:
 * "Confirmar" (solo cambia el estado) y "WhatsApp" (le pide al cliente que confirme).
 */
export function PendingOnline({ items, total, businessName, today }: PendingOnlineProps) {
  // Las confirmadas desaparecen de la lista del servidor; se quedan acá para poder avisarle al cliente.
  const [confirmed, setConfirmed] = useState<Item[]>([]);
  const confirmedIds = new Set(confirmed.map((c) => c.id));
  const rows = [
    ...items.filter((i) => !confirmedIds.has(i.id)).map((i) => ({ item: i, done: false })),
    ...confirmed.map((i) => ({ item: i, done: true })),
  ].sort((a, b) => `${a.item.date}${a.item.start}`.localeCompare(`${b.item.date}${b.item.start}`));

  if (!rows.length) return null;
  const extra = Math.max(total - items.length, 0);
  // Las que siguen esperando: las de la lista sin confirmar + las que no entran en la lista.
  const pendingCount = items.filter((i) => !confirmedIds.has(i.id)).length + extra;

  return (
    <HomeSection
      title={
        pendingCount > 0
          ? `Tenés ${pendingCount} reserva${pendingCount === 1 ? "" : "s"} online por confirmar`
          : "Reservas online al día"
      }
      detail="Las hicieron tus clientes desde tu página."
    >
      <HomeList>
        {rows.map(({ item, done }) => (
          <Row key={item.id} item={item} done={done} businessName={businessName} today={today} onConfirmed={(i) => setConfirmed((c) => [...c, i])} />
        ))}
      </HomeList>

      {extra > 0 && (
        <Link
          href={agendaHref(items[items.length - 1].date, "semana")}
          className="flex items-center justify-center gap-1.5 border-t px-4 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-raised hover:text-foreground"
        >
          Y {extra} más en la agenda <ArrowRight className="size-4" />
        </Link>
      )}
    </HomeSection>
  );
}

function Row({
  item,
  done,
  businessName,
  today,
  onConfirmed,
}: {
  item: Item;
  done: boolean;
  businessName: string;
  today: string;
  onConfirmed: (item: Item) => void;
}) {
  const templates = useMessageTemplates();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const data = {
    clientName: item.clientName,
    serviceName: item.serviceName,
    date: item.date,
    time: item.start,
    businessName,
    today,
    manageToken: item.manageToken,
    templates,
  };
  // Le pide al cliente que confirme que va; se puede mandar antes o después de confirmar.
  const chat = whatsAppLink(item.clientPhone, messages.confirmation(data));

  const confirm = () => {
    setError(null);
    startTransition(async () => {
      const result = await setAppointmentStatus(item.id, "confirmed");
      if (result.ok) onConfirmed(item);
      else setError(result.error);
    });
  };

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
      {/* Toda la reserva abre el turno en la agenda (detalle con todas las opciones: atender ahora, reprogramar…). */}
      <Link
        href={`${agendaHref(item.date, "dia")}&turno=${item.id}`}
        className="-mx-1.5 flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1.5 py-1 outline-none transition-colors hover:bg-inset focus-visible:ring-2 focus-visible:ring-ring"
        title="Ver el turno"
      >
        <span className="flex w-16 shrink-0 flex-col">
          <span className="text-xs text-muted-foreground">
            {item.date === today ? "Hoy" : shortDayLabel(item.date)}
          </span>
          <span className="text-sm font-mono tabular">{item.start}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold">{item.clientName}</span>
          <span className="block truncate text-sm text-muted-foreground">{item.serviceName}</span>
          {error && <span className="mt-0.5 block text-xs text-destructive">{error}</span>}
        </span>
      </Link>
      {/* Celular: botones abajo a lo ancho (si no, el nombre no entra). */}
      <div className="flex basis-full items-center gap-2 *:flex-1 *:justify-center sm:basis-auto sm:*:flex-none">
        {chat && (
          <a
            href={chat}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Pedirle confirmación a ${item.clientName} por WhatsApp`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-success/30 bg-success-soft px-2.5 text-sm font-medium text-success transition-colors hover:bg-success/20"
          >
            <MessageCircle className="size-3.5" /> WhatsApp
          </a>
        )}
        {done ? (
          <span className="inline-flex h-9 items-center gap-1 px-1 text-sm font-medium text-success">
            <Check className="size-3.5" /> Confirmado
          </span>
        ) : (
          <button
            type="button"
            onClick={confirm}
            disabled={pending}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground transition-opacity",
              pending && "opacity-60",
            )}
          >
            {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" strokeWidth={3} />}
            Confirmar
          </button>
        )}
      </div>
    </li>
  );
}
