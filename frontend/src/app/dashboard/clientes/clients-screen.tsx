"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarPlus, Check, Lock, MessageCircle, Pencil, Search, Users, X } from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { formatPYG } from "@/lib/format";
import type { ClientSummary } from "@/lib/clients/data";
import { CLIENT_TAG_LABELS, type ClientTag } from "@/lib/clients/schemas";
import { UPGRADE_HREF } from "@/lib/plans";
import { whatsAppLink } from "@/lib/whatsapp";
import type { ServiceOption } from "../agenda/new-appointment-form";
import { ClientPanel } from "./client-panel";
import { dayMonth } from "./dates";

type ClientsScreenProps = {
  clients: ClientSummary[];
  initialOpenId: string | null;
  today: string;
  seesEveryone: boolean;
  services: ServiceOption[];
  /** Con historial (Profesional): última visita, visitas, cobrado, etiquetas y orden por visitas. */
  history: boolean;
};

type Sort = "recent" | "name" | "visits";
type OpenMode = "view" | "book" | "edit";
type Filter = "all" | ClientTag;

/** Filas que se muestran por tanda. */
const PAGE = 60;

/** Sin acentos y en minúsculas, para buscar "benitez" y encontrar "Benítez". */
const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function ClientsScreen({ clients, initialOpenId, today, seesEveryone, services, history }: ClientsScreenProps) {
  const isMobile = useMediaQuery("(max-width: 639px)");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(PAGE);
  // La ficha del cliente es del Profesional (history). En el Básico solo se abren "Nuevo turno" y "Editar".
  const [openId, setOpenId] = useState<string | null>(history ? initialOpenId : null);
  const [openMode, setOpenMode] = useState<OpenMode>("view");
  // Básico: tocar la fila (o llegar con ?cliente=) avisa que la ficha es del Profesional.
  const [upsell, setUpsell] = useState(!history && !!initialOpenId);
  const open = (id: string, mode: OpenMode = "view") => {
    if (mode === "view" && !history) return setUpsell(true);
    setOpenMode(mode);
    setOpenId(id);
  };
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: clients.length, new: 0, frequent: 0, lost: 0 };
    for (const cl of clients) for (const t of cl.tags) c[t]++;
    return c;
  }, [clients]);

  const list = useMemo(() => {
    const q = fold(query.trim());
    const digits = query.replace(/\D/g, "");
    const filtered = clients.filter((c) => {
      if (filter !== "all" && !c.tags.includes(filter)) return false;
      if (!q) return true;
      if (fold(c.name).includes(q)) return true;
      return digits.length >= 3 && !!c.phone && c.phone.replace(/\D/g, "").includes(digits);
    });
    const byName = (a: ClientSummary, b: ClientSummary) => a.name.localeCompare(b.name, "es");
    return filtered.sort((a, b) =>
      sort === "name" ? byName(a, b) : sort === "visits" ? b.visits - a.visits || byName(a, b) : b.activity - a.activity,
    );
  }, [clients, query, sort, filter]);

  const close = () => {
    setOpenId(null);
    // Saca "?cliente=" de la dirección sin recargar.
    if (window.location.search.includes("cliente=")) window.history.replaceState(null, "", "/dashboard/clientes");
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Clientes</h2>
          <p className="text-sm text-muted-foreground">
            {clients.length
              ? `${clients.length} cliente${clients.length === 1 ? "" : "s"}. Se agregan solos al cargar un turno o cuando te reservan online.`
              : "Se agregan solos al cargar un turno o cuando te reservan online."}
          </p>
        </div>
      </div>

      {upsell && (
        <p
          role="status"
          className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-primary-soft px-3 py-2.5 text-sm"
        >
          <Lock className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            La ficha del cliente, con su historial, visitas y cobros, es del plan Profesional.{" "}
            <Link href={UPGRADE_HREF} className="font-medium whitespace-nowrap text-primary hover:underline">
              Pasar a Profesional
            </Link>
          </span>
          <button
            type="button"
            onClick={() => setUpsell(false)}
            aria-label="Cerrar aviso"
            className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </p>
      )}

      {notice && (
        <p className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2 text-sm text-success" aria-live="polite">
          <Check className="size-4" /> {notice}
        </p>
      )}

      {clients.length === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line-strong px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Users className="size-5" />
          </div>
          <h3 className="font-medium">Todavía no tenés clientes</h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            Cuando cargues un turno en la Agenda o alguien reserve desde tu página, el cliente aparece acá con su historial.
          </p>
        </section>
      ) : (
        <>
          {/* Buscar, filtrar y ordenar: en una línea en la compu. */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative lg:w-80 lg:shrink-0">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShown(PAGE);
                }}
                placeholder="Buscar por nombre o celular"
                aria-label="Buscar cliente"
                className="h-10 bg-card pr-9 pl-9"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Borrar búsqueda"
                  className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-faint hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
            <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Filtrar">
                {((history ? ["all", "new", "frequent", "lost"] : ["all", "new"]) as Filter[]).map((f) => (
                  <Pill key={f} selected={filter === f} onClick={() => setFilter(f)}>
                    {f === "all" ? "Todos" : f === "lost" ? "No volvieron" : `${CLIENT_TAG_LABELS[f]}s`}
                    <span className="text-[11px] tabular-nums opacity-70">{counts[f]}</span>
                  </Pill>
                ))}
              </div>
              <div className="flex gap-1 rounded-lg bg-inset p-1" role="radiogroup" aria-label="Ordenar">
                {(
                  [
                    ["recent", "Recientes"],
                    ["name", "A–Z"],
                    ["visits", "Más visitas"],
                  ] as [Sort, string][]
                )
                  .filter(([value]) => history || value !== "visits")
                  .map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={sort === value}
                      onClick={() => setSort(value)}
                      className={cn(
                        "h-7 rounded-md px-2.5 text-xs transition-colors",
                        sort === value
                          ? "bg-segment font-medium text-foreground shadow-[var(--segment-shadow)]"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {label}
                    </button>
                  ))}
              </div>
            </div>
          </div>

          {/* Lista */}
          {list.length === 0 ? (
            <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
              No encontramos clientes{query.trim() ? ` con “${query.trim()}”` : " con ese filtro"}.
            </p>
          ) : (
            <section className="overflow-hidden rounded-xl bg-card shadow-[var(--card-shadow)] ring-1 ring-border">
              <div
                aria-hidden="true"
                className={cn(
                  "hidden gap-x-4 border-b bg-inset/60 px-5 py-2.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase md:grid",
                  history ? COLS_HISTORY : COLS_BASIC,
                )}
              >
                <span>Cliente</span>
                <span>Etiqueta</span>
                {history && <span>Última visita</span>}
                <span>Próximo turno</span>
                {history && <span className="text-right">Visitas</span>}
                {history && <span className="text-right">{seesEveryone ? "Cobrado" : "Cobrado (tuyo)"}</span>}
                <span />
              </div>
              <ul className="divide-y">
                {list.slice(0, shown).map((c) => (
                  <ClientRow
                    key={c.id}
                    client={c}
                    today={today}
                    history={history}
                    canBook={services.length > 0}
                    onOpen={(mode) => open(c.id, mode)}
                  />
                ))}
              </ul>
              {list.length > shown && (
                <button
                  type="button"
                  onClick={() => setShown((n) => n + PAGE)}
                  className="w-full border-t px-4 py-3 text-sm text-muted-foreground transition-colors hover:bg-raised hover:text-foreground"
                >
                  Ver más ({list.length - shown})
                </button>
              )}
            </section>
          )}
        </>
      )}

      <Sheet open={!!openId} onOpenChange={(o) => !o && close()}>
        <SheetContent
          side={isMobile ? "bottom" : "center"}
          className={cn("gap-0 p-0", isMobile
              ? // Vista rápida: el alto de lo que muestra; "Nuevo turno" (largo) llega al máximo y se desplaza.
                cn("rounded-t-2xl", openMode === "view" ? "data-[side=bottom]:h-auto data-[side=bottom]:max-h-[94dvh]" : "data-[side=bottom]:h-[94dvh]")
              : "sm:max-w-lg")}
        >
          {openId && (
            <ClientPanel
              key={`${openId}-${openMode}`}
              clientId={openId}
              initialMode={openMode}
              formOnly={!history}
              today={today}
              services={services}
              onNotice={setNotice}
              onClose={close}
            />
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

/** Columnas en la compu: Cliente · Etiqueta · (Última visita) · Próximo turno · (Visitas · Cobrado) · Acciones. */
const COLS_HISTORY = "md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_6.5rem_8rem_4rem_7rem_4.75rem]";
// Básico: suma "Editar" a las acciones (no tiene ficha).
const COLS_BASIC = "md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_8rem_7rem]";

function ClientRow({
  client: c,
  today,
  history,
  canBook,
  onOpen,
}: {
  client: ClientSummary;
  today: string;
  history: boolean;
  canBook: boolean;
  onOpen: (mode?: OpenMode) => void;
}) {
  const firstName = c.name.trim().split(/\s+/)[0];
  const chat = whatsAppLink(c.phone, `Hola ${firstName}, `);
  const next = c.next ? `${c.next.date === today ? "Hoy" : dayMonth(c.next.date, today)} · ${c.next.time}` : null;

  return (
    <li
      className={cn(
        "grid items-center md:gap-x-4 md:px-5",
        // Celular, Básico: los íconos a la derecha de la fila (no hay ficha donde buscarlos).
        history ? "grid-cols-[minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)_auto]",
        history ? COLS_HISTORY : COLS_BASIC,
      )}
    >
      <button
        type="button"
        onClick={() => onOpen()}
        className={cn(
          "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-3 text-left transition-colors outline-none hover:bg-inset focus-visible:bg-inset",
          "md:-mx-2 md:grid-cols-subgrid md:gap-x-4 md:rounded-lg md:px-2 md:[grid-column:1/-2]",
        )}
      >
        <span className="min-w-0">
          <span className="block truncate font-semibold">{c.name}</span>
          <span className="block truncate text-sm text-muted-foreground tabular-nums">{c.phone ?? "Sin celular"}</span>
          {/* Celular: resumen en una línea */}
          <span className="mt-0.5 block truncate text-xs text-muted-foreground md:hidden">
            {next
              ? `Próximo: ${next}`
              : c.lastVisit
                ? `Última visita: ${dayMonth(c.lastVisit, today)}`
                : history
                  ? "Sin visitas todavía"
                  : "Sin turnos por venir"}
            {c.visits > 0 && ` · ${c.visits} visita${c.visits === 1 ? "" : "s"}`}
          </span>
        </span>
        <span className="flex flex-wrap justify-end gap-1 md:justify-start">
          {c.tags.map((t) => (
            <TagChip key={t} tag={t} />
          ))}
        </span>
        {history && (
          <span className="hidden text-sm text-secondary-foreground md:block">
            {c.lastVisit ? dayMonth(c.lastVisit, today) : <span className="text-faint">—</span>}
          </span>
        )}
        <span className="hidden text-sm tabular-nums md:block">
          {next ?? <span className="text-faint">—</span>}
        </span>
        {history && (
          <>
            <span className="hidden text-right text-sm tabular-nums md:block">{c.visits}</span>
            <span className="hidden text-right text-sm font-medium tabular-nums md:block">
              {c.totalPaid ? formatPYG(c.totalPaid) : <span className="font-normal text-faint">—</span>}
            </span>
          </>
        )}
      </button>
      {/* Acciones: siempre en la misma columna. En la ficha (Profesional) está todo; en el Básico, también Editar. */}
      <span className={cn("justify-end gap-1 md:flex", history ? "hidden" : "flex pr-2 md:p-0")}>
        {chat ? (
          <IconAction href={chat} label={`Escribir a ${c.name} por WhatsApp`} title="WhatsApp" tone="success">
            <MessageCircle className="size-4" />
          </IconAction>
        ) : (
          <span className="size-8" aria-hidden="true" />
        )}
        {canBook && (
          <IconAction onClick={() => onOpen("book")} label={`Nuevo turno para ${c.name}`} title="Nuevo turno">
            <CalendarPlus className="size-4" />
          </IconAction>
        )}
        {!history && (
          <IconAction onClick={() => onOpen("edit")} label={`Editar ${c.name}`} title="Editar">
            <Pencil className="size-4" />
          </IconAction>
        )}
      </span>
    </li>
  );
}

function IconAction({
  href,
  onClick,
  label,
  title,
  tone = "primary",
  children,
}: {
  href?: string;
  onClick?: () => void;
  label: string;
  title: string;
  tone?: "primary" | "success";
  children: React.ReactNode;
}) {
  const className = cn(
    "flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors",
    tone === "success" ? "hover:bg-success-soft hover:text-success" : "hover:bg-primary-soft hover:text-primary",
  );
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={title} className={className}>
      {children}
    </a>
  ) : (
    <button type="button" onClick={onClick} aria-label={label} title={title} className={className}>
      {children}
    </button>
  );
}

export function TagChip({ tag }: { tag: ClientTag }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
        tag === "new" && "bg-primary-soft text-primary",
        tag === "frequent" && "bg-success-soft text-success",
        tag === "lost" && "bg-warning-soft text-warning",
      )}
    >
      {CLIENT_TAG_LABELS[tag]}
    </span>
  );
}

function Pill({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
        selected
          ? "border-primary/60 bg-primary-soft text-primary"
          : "bg-card text-muted-foreground hover:border-line-strong hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
