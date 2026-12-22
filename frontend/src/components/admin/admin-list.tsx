"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Clock, Loader2, MessageCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  cancelRequest,
  confirmPayment,
  extendAccess,
  undoPayment,
  updateBusiness,
  type AdminResult,
} from "@/lib/admin/actions";
import { PLAN_LABELS, type Plan } from "@/lib/plans";
import { FOLLOW_UP_LABELS, type FollowUp } from "@/lib/admin/follow-up";
import type { AdminSummary } from "@/lib/admin/summary";
import { formatThousands } from "@/lib/format";
import { cn } from "@/lib/utils";

export type AdminRow = {
  id: string;
  name: string;
  slug: string;
  plan: Plan;
  planLabel: string;
  /** Vencimiento como "2027-01-18" (null = sin vencimiento). */
  untilDate: string | null;
  ownerName: string | null;
  ownerEmail: string | null;
  whatsappHref: string | null;
  status: { label: string; tone: "neutral" | "info" | "warning" | "danger" | "success" };
  /** Plan pago pedido y todavía sin confirmar. */
  pending: {
    planLabel: string;
    since: string | null;
    /** "diferencia": Básico → Profesional; "al-vencer": Profesional → Básico; "mes": mes completo. */
    kind: "mes" | "anual" | "diferencia" | "al-vencer";
    /** "por mes" | "por año" */
    per: string;
    /** Solo en la diferencia anual: "6 meses". */
    months: string | null;
    amount: string;
    fullAmount: string;
    /** Precio del año del plan pedido. */
    yearAmount: string;
    until: string | null;
  } | null;
  /** A quién conviene escribirle (null = nada que hacer). */
  followUp: FollowUp | null;
  usage: {
    /** Turnos cargados en los últimos 30 días (y cuántos fueron reservas online). */
    last30: number;
    online30: number;
    total: number;
    services: number;
    /** "hoy" · "hace 5 días" · "nunca" */
    lastSeen: string;
  };
  canExtend: boolean;
  /** Precio del mes que se registra con "Registrar pago" (null = Empresa, sin precio fijo). */
  renewAmount: string | null;
  /** Precio del año (null = Empresa). */
  renewYearAmount: string | null;
};

export type AdminPaymentRow = {
  id: string;
  date: string;
  businessName: string;
  /** null = el negocio se borró. */
  slug: string | null;
  planLabel: string;
  modeLabel: string;
  amount: string;
  undone: boolean;
  /** Es el último pago (no deshecho) del negocio. */
  canUndo: boolean;
};

const TONES: Record<AdminRow["status"]["tone"], string> = {
  neutral: "bg-raised text-muted-foreground",
  info: "bg-primary-soft text-primary",
  warning: "bg-warning-soft text-warning",
  danger: "bg-destructive/10 text-destructive",
  success: "bg-success/10 text-success",
};

/** "Peluquería Ána" → "peluqueria ana" (buscar sin importar tildes ni mayúsculas). */
function fold(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function AdminList({
  rows,
  payments,
  summary,
}: {
  rows: AdminRow[];
  payments: AdminPaymentRow[];
  summary: AdminSummary;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FollowUp | null>(null);
  const q = fold(query.trim());
  const shown = useMemo(
    () =>
      q ? rows.filter((r) => [r.name, r.slug, r.ownerName ?? "", r.ownerEmail ?? ""].some((f) => fold(f).includes(q))) : rows,
    [rows, q],
  );
  const listed = filter ? shown.filter((r) => r.followUp === filter) : shown;
  const shownPayments = useMemo(
    () => (q ? payments.filter((p) => [p.businessName, p.slug ?? ""].some((f) => fold(f).includes(q))) : payments),
    [payments, q],
  );
  const pending = shown.filter((r) => r.pending);

  return (
    <div className="flex w-full max-w-5xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Administración</h1>
        <label className="relative w-full sm:w-80">
          <span className="sr-only">Buscar negocio</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por negocio, dirección o dueño"
            className="h-10 pl-9"
          />
        </label>
      </div>

      <SummaryCards summary={summary} total={rows.length} />

      <section aria-labelledby="pendientes" className="flex flex-col gap-3">
        <h2 id="pendientes" className="text-lg font-semibold">
          Pagos pendientes
        </h2>
        {pending.length === 0 ? (
          <p className="rounded-2xl bg-card px-5 py-6 text-sm text-muted-foreground ring-1 ring-border">
            {query ? "Ningún pago pendiente coincide con la búsqueda." : "No hay pagos pendientes."}
          </p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {pending.map((r) => (
              <PendingCard key={r.id} row={r} />
            ))}
          </ul>
        )}
      </section>

      <Tabs defaultValue="negocios" className="gap-4">
        <TabsList className="h-10 w-full rounded-lg bg-inset p-1 ring-1 ring-border/50 ring-inset sm:w-80 group-data-horizontal/tabs:h-10">
          <TabsTrigger value="negocios">Negocios</TabsTrigger>
          <TabsTrigger value="pagos">Pagos</TabsTrigger>
        </TabsList>

        <TabsContent value="negocios" className="flex flex-col gap-3">
          <FollowUpFilters rows={shown} value={filter} onChange={setFilter} />
          {listed.length === 0 ? (
            <p className="rounded-2xl bg-card px-5 py-6 text-sm text-muted-foreground ring-1 ring-border">
              {query ? `Ningún negocio coincide con “${query}”.` : "No hay negocios en este grupo."}
            </p>
          ) : (
            <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-border">
              {/* Títulos de las columnas (en el celular cada dato lleva su rótulo). */}
              <div
                aria-hidden="true"
                className={cn(
                  ROW_GRID,
                  "hidden border-b bg-inset/60 px-5 py-2.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase md:grid",
                )}
              >
                <span>Negocio</span>
                <span>Dueño</span>
                <span>Plan</span>
                <span>Uso</span>
                <span>Acciones</span>
              </div>
              <ul aria-label="Todos los negocios" className="divide-y">
                {listed.map((r) => (
                  <BusinessItem key={r.id} row={r} />
                ))}
              </ul>
            </div>
          )}
        </TabsContent>

        <TabsContent value="pagos" className="flex flex-col gap-4">
          <MonthTotals summary={summary} />
          {shownPayments.length === 0 ? (
            <p className="rounded-2xl bg-card px-5 py-6 text-sm text-muted-foreground ring-1 ring-border">
              {query ? "Ningún pago coincide con la búsqueda." : "Todavía no confirmaste ningún pago."}
            </p>
          ) : (
            <ul aria-label="Historial de pagos" className="divide-y rounded-2xl bg-card ring-1 ring-border">
              {shownPayments.map((p) => (
                <PaymentItem key={p.id} payment={p} />
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

const FILTERS: FollowUp[] = ["prueba-por-terminar", "plan-por-vencer", "vencido", "sin-usar"];

/** Grupos para el seguimiento: cada uno filtra la lista y su WhatsApp ya trae el mensaje que corresponde. */
function FollowUpFilters({
  rows,
  value,
  onChange,
}: {
  rows: AdminRow[];
  value: FollowUp | null;
  onChange: (v: FollowUp | null) => void;
}) {
  const chip = (active: boolean) =>
    cn(
      "rounded-full px-3 py-1 text-sm font-medium ring-1 transition-colors",
      active ? "bg-primary text-primary-foreground ring-primary" : "bg-card text-foreground ring-border hover:bg-raised",
    );
  return (
    <div role="group" aria-label="Seguimiento" className="flex flex-wrap gap-2">
      <button type="button" aria-pressed={value === null} className={chip(value === null)} onClick={() => onChange(null)}>
        Todos <span className="tabular-nums opacity-70">{rows.length}</span>
      </button>
      {FILTERS.map((f) => {
        const count = rows.filter((r) => r.followUp === f).length;
        return (
          <button
            key={f}
            type="button"
            aria-pressed={value === f}
            className={chip(value === f)}
            onClick={() => onChange(value === f ? null : f)}
          >
            {FOLLOW_UP_LABELS[f]} <span className="tabular-nums opacity-70">{count}</span>
          </button>
        );
      })}
    </div>
  );
}

function SummaryCards({ summary: s, total }: { summary: AdminSummary; total: number }) {
  const month = s.months[0];
  const cards = [
    { label: "Pagando", value: String(s.paying), detail: `Gs. ${formatThousands(s.monthlyRevenue)} por mes` },
    {
      label: "En prueba",
      value: String(s.trial),
      detail: s.trialEndingSoon ? `${s.trialEndingSoon} terminan en 3 días o menos` : "Ninguna por terminar",
    },
    { label: "Vencidos", value: String(s.expired), detail: `De ${total} ${total === 1 ? "negocio" : "negocios"}` },
    {
      label: `Cobrado en ${month.label.split(" ")[0]}`,
      value: `Gs. ${formatThousands(month.total)}`,
      detail: month.count === 1 ? "1 pago" : `${month.count} pagos`,
    },
    { label: "Nuevos", value: String(s.newThisWeek), detail: "En los últimos 7 días" },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((c) => (
        <div key={c.label} className="flex flex-col gap-1 rounded-2xl bg-card p-4 ring-1 ring-border last:col-span-2 sm:last:col-span-1">
          <dt className="text-sm text-muted-foreground">{c.label}</dt>
          <dd className="text-2xl font-semibold tracking-tight tabular-nums">{c.value}</dd>
          <dd className="text-xs text-muted-foreground">{c.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

function MonthTotals({ summary }: { summary: AdminSummary }) {
  const max = Math.max(...summary.months.map((m) => m.total), 1);
  return (
    <section aria-label="Cobrado por mes" className="rounded-2xl bg-card p-5 ring-1 ring-border">
      <h3 className="text-sm font-medium text-muted-foreground">Cobrado por mes</h3>
      <ul className="mt-3 flex flex-col gap-2">
        {summary.months.map((m) => (
          <li key={m.key} className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-3 text-sm">
            <span className="first-letter:uppercase">{m.label}</span>
            <span className="h-2 rounded-full bg-raised" aria-hidden="true">
              <span className="block h-full rounded-full bg-primary" style={{ width: `${(m.total / max) * 100}%` }} />
            </span>
            <span className="text-right font-medium tabular-nums">Gs. {formatThousands(m.total)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PaymentItem({ payment: p }: { payment: AdminPaymentRow }) {
  return (
    <li
      className={cn("flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between", p.undone && "opacity-60")}
      aria-label={`Pago de ${p.businessName}`}
    >
      <div className="min-w-0">
        <p className="truncate font-medium">
          {p.businessName}
          {p.slug && <span className="ml-2 text-sm font-normal text-muted-foreground">/{p.slug}</span>}
        </p>
        <p className="text-sm text-muted-foreground">
          {p.date} · {p.planLabel} · {p.modeLabel}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className={cn("font-semibold tabular-nums", p.undone && "line-through")}>{p.amount}</span>
        {p.undone ? (
          <span className="rounded-full bg-raised px-2.5 py-0.5 text-xs font-medium text-muted-foreground">Deshecho</span>
        ) : (
          p.canUndo && <ActionButton label="Deshacer" run={() => undoPayment(p.id)} />
        )}
      </div>
    </li>
  );
}

function PendingCard({ row }: { row: AdminRow }) {
  const p = row.pending!;
  // Qué pide, cuánto hay que cobrarle y cómo está hoy, cada cosa con su nombre.
  const facts: { label: string; value: React.ReactNode }[] =
    p.kind === "diferencia"
      ? [
          { label: "Pide", value: <>{row.planLabel} → {p.planLabel}</> },
          { label: "A cobrar", value: <>Diferencia{p.months ? ` por ${p.months}` : ""}: {p.amount}</> },
          { label: "Vencimiento", value: <>Sigue el {p.until}</> },
        ]
      : p.kind === "al-vencer"
        ? [
            { label: "Pide", value: <>{row.planLabel} → {p.planLabel}</> },
            { label: "A cobrar", value: <><span className="whitespace-nowrap">{p.amount}</span> <span className="whitespace-nowrap">{p.per}</span></> },
            { label: "Cuándo", value: <>Al vencer, el {p.until}</> },
          ]
        : [
            { label: "Pide", value: <>Plan {p.planLabel}{p.kind === "anual" && ", pago anual"}</> },
            { label: "A cobrar", value: <><span className="whitespace-nowrap">{p.amount}</span> <span className="whitespace-nowrap">{p.per}</span></> },
            { label: "Ahora", value: row.status.label },
          ];
  return (
    <li className="flex flex-col rounded-2xl bg-card ring-1 ring-warning/40" aria-label={`Pago pendiente de ${row.name}`}>
      <div className="flex items-start justify-between gap-3 px-5 pt-4">
        <div className="min-w-0">
          <p className="truncate font-semibold">{row.name}</p>
          <a
            href={`/${row.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            title={`/${row.slug}`}
            className="block truncate text-sm text-muted-foreground hover:text-foreground hover:underline"
          >
            /{row.slug}
          </a>
        </div>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-medium text-warning">
          <Clock className="size-3" aria-hidden="true" />
          {p.since ? `Pidió el ${p.since}` : "Pendiente"}
        </span>
      </div>

      <dl className="mx-5 mt-3 grid grid-cols-3 gap-3 rounded-xl bg-inset/70 px-4 py-3">
        {facts.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{f.label}</dt>
            <dd className="text-sm font-semibold">{f.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mx-5 mt-3">
        <Owner row={row} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t px-5 py-3">
        {p.kind === "diferencia" ? (
          <>
            <ActionButton
              label={`Confirmar diferencia · ${p.amount}`}
              primary
              run={() => confirmPayment(row.id, "diferencia")}
            />
            <ActionButton label={`Confirmar mes completo · ${p.fullAmount}`} run={() => confirmPayment(row.id, "mes")} />
          </>
        ) : p.kind === "anual" ? (
          <>
            <ActionButton label={`Confirmar año · ${p.amount}`} primary run={() => confirmPayment(row.id, "anual")} />
            <ActionButton label={`Pagó solo 1 mes · ${p.fullAmount}`} run={() => confirmPayment(row.id, "mes")} />
          </>
        ) : (
          <>
            <ActionButton label={`Confirmar pago · ${p.amount}`} primary run={() => confirmPayment(row.id, "mes")} />
            {p.kind === "mes" && (
              <ActionButton label={`Pagó el año · ${p.yearAmount}`} run={() => confirmPayment(row.id, "anual")} />
            )}
          </>
        )}
        <ActionButton label="Cancelar pedido" quiet run={() => cancelRequest(row.id)} />
      </div>
    </li>
  );
}

/** Dueño: nombre, correo y botón de WhatsApp (en la lista y en los pagos pendientes). */
function Owner({ row }: { row: AdminRow }) {
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{row.ownerName ?? row.ownerEmail ?? "—"}</p>
        {row.ownerName && row.ownerEmail && (
          <p className="truncate text-xs text-muted-foreground" title={row.ownerEmail}>
            {row.ownerEmail}
          </p>
        )}
      </div>
      {row.whatsappHref && (
        <a
          href={row.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`WhatsApp de ${row.ownerName ?? row.name}`}
          title="Escribir por WhatsApp"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-success-soft text-success transition-colors hover:bg-success/15"
        >
          <MessageCircle className="size-4" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

/** Columnas de la lista de negocios: negocio · dueño · plan · uso · acciones. */
const ROW_GRID = "md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_11rem_minmax(0,1fr)_13rem] md:items-center md:gap-6";

/** Rótulo de un dato: solo en el celular (en pantalla grande lo dice el título de la columna). */
function CellLabel({ children }: { children: React.ReactNode }) {
  return <span className="mb-0.5 block text-[11px] font-semibold tracking-wide text-muted-foreground uppercase md:hidden">{children}</span>;
}

function BusinessItem({ row }: { row: AdminRow }) {
  const [editing, setEditing] = useState(false);
  const u = row.usage;
  return (
    <li className="flex flex-col gap-4 px-5 py-4" aria-label={row.name}>
      <div className={cn("grid grid-cols-2 gap-x-4 gap-y-3", ROW_GRID)}>
        {/* Negocio: nombre y su página */}
        <div className="col-span-2 min-w-0 md:col-span-1">
          <p className="truncate font-semibold">{row.name}</p>
          <a
            href={`/${row.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            title={`/${row.slug}`}
            className="block truncate text-sm text-muted-foreground hover:text-foreground hover:underline"
          >
            /{row.slug}
          </a>
        </div>

        {/* Dueño: nombre, correo y WhatsApp */}
        <div className="col-span-2 min-w-0 md:col-span-1">
          <CellLabel>Dueño</CellLabel>
          <Owner row={row} />
        </div>

        {/* Plan y vencimiento */}
        <div className="flex min-w-0 flex-col items-start gap-1">
          <CellLabel>Plan</CellLabel>
          <span className="text-sm font-medium">{row.planLabel}</span>
          <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", TONES[row.status.tone])}>{row.status.label}</span>
          {row.pending && (
            <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-medium whitespace-nowrap text-warning">Pidió {row.pending.planLabel} · sin pagar</span>
          )}
        </div>

        {/* Uso: turnos del último mes primero (lo que dice si lo usa) */}
        <div className="min-w-0">
          <CellLabel>Uso</CellLabel>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-xs">
            <dt className="text-muted-foreground">Turnos en 30 días</dt>
            <dd className="font-semibold tabular-nums">
              {u.last30}
              {u.online30 > 0 && <span className="font-normal text-muted-foreground"> ({u.online30} online)</span>}
            </dd>
            <dt className="text-muted-foreground">Turnos en total</dt>
            <dd className="tabular-nums">{u.total}</dd>
            <dt className="text-muted-foreground">Servicios</dt>
            <dd className={cn("tabular-nums", u.services === 0 && "text-warning")}>{u.services === 0 ? "Ninguno" : u.services}</dd>
            <dt className="text-muted-foreground">Última entrada</dt>
            <dd className={cn(u.lastSeen === "nunca" && "text-warning")}>{u.lastSeen === "nunca" ? "Nunca" : u.lastSeen}</dd>
          </dl>
        </div>

        {/* Acciones */}
        <div className="col-span-2 flex flex-wrap items-start gap-2 md:col-span-1 md:flex-col md:items-stretch">
          {row.canExtend && <ActionButton label="+7 días de prueba" run={() => extendAccess(row.id, 7)} />}
          <ActionButton
            label={row.renewAmount ? `Pagó 1 mes · ${row.renewAmount}` : "Pagó 1 mes"}
            run={() => confirmPayment(row.id, "mes")}
          />
          <ActionButton
            label={row.renewYearAmount ? `Pagó 1 año · ${row.renewYearAmount}` : "Pagó 1 año"}
            run={() => confirmPayment(row.id, "anual")}
          />
          <Button type="button" size="sm" variant="ghost" aria-expanded={editing} onClick={() => setEditing((v) => !v)}>
            {editing ? "Cerrar" : "Editar plan"}
          </Button>
        </div>
      </div>
      {editing && <EditBusiness row={row} onDone={() => setEditing(false)} />}
    </li>
  );
}

/** Cambiar plan y vencimiento a mano, sin anotar un pago (Empresa, regalos, correcciones). */
function EditBusiness({ row, onDone }: { row: AdminRow; onDone: () => void }) {
  const [plan, setPlan] = useState<Plan>(row.plan);
  const [noExpiry, setNoExpiry] = useState(row.untilDate === null);
  const [until, setUntil] = useState(row.untilDate ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      aria-label={`Editar ${row.name}`}
      className="flex flex-col gap-4 rounded-xl bg-inset p-4 ring-1 ring-border/60"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const r = await updateBusiness(row.id, plan, noExpiry ? null : until || null);
          if (r.ok) onDone();
          else setError(r.error);
        });
      }}
    >
      <div>
        <p className="text-sm font-medium">Cambiar el plan a mano</p>
        <p className="text-xs text-muted-foreground">
          Para regalar días, corregir un error o dar un plan sin cobrar. No queda anotado como pago.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-[12rem_minmax(0,16rem)] sm:items-start">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Plan</span>
          <select
            value={plan}
            onChange={(e) => setPlan(e.target.value as Plan)}
            className="h-10 rounded-lg border border-input bg-card px-2.5 text-sm"
          >
            {(Object.keys(PLAN_LABELS) as Plan[]).map((p) => (
              <option key={p} value={p}>
                {PLAN_LABELS[p]}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-col gap-1.5 text-sm">
          <label htmlFor={`vence-${row.id}`} className="font-medium">
            Vence el
          </label>
          <Input
            id={`vence-${row.id}`}
            type="date"
            value={until}
            disabled={noExpiry}
            required={!noExpiry}
            onChange={(e) => setUntil(e.target.value)}
            className="h-10 bg-card"
          />
          <label className="mt-1 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={noExpiry} onChange={(e) => setNoExpiry(e.target.checked)} className="size-4 accent-primary" />
            Sin vencimiento
          </label>
          <p className="text-xs text-muted-foreground">Nunca vence: no le aparece la prueba ni el aviso de pagar.</p>
        </div>
      </div>
      <p className="rounded-lg bg-card px-3 py-2 text-xs text-muted-foreground ring-1 ring-border/60">
        ¿Te pagó? Usá <span className="font-medium text-foreground">Pagó 1 mes</span>: suma un mes y lo anota en Pagos.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 border-t pt-3">
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" size="sm" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />} Guardar cambios
        </Button>
      </div>
    </form>
  );
}

/** Botón que pide un segundo toque para confirmar (así no se registra un pago sin querer). */
function ActionButton({
  label,
  primary,
  quiet,
  run,
}: {
  label: string;
  primary?: boolean;
  /** Acción secundaria (sin borde). */
  quiet?: boolean;
  run: () => Promise<AdminResult>;
}) {
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <div className="flex flex-col gap-1">
      <Button
        type="button"
        size="sm"
        variant={armed || primary ? "default" : quiet ? "ghost" : "outline"}
        className={cn(armed && "bg-warning text-primary-foreground hover:bg-warning/90")}
        disabled={pending}
        onClick={() => {
          if (!armed) {
            setError(null);
            setArmed(true);
            return;
          }
          setArmed(false);
          startTransition(async () => {
            const r = await run();
            if (!r.ok) setError(r.error);
          });
        }}
      >
        {pending && <Loader2 className="animate-spin" />}
        {armed ? "¿Seguro? Tocá de nuevo" : label}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
