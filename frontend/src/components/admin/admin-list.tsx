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
    kind: "mes" | "diferencia" | "al-vencer";
    amount: string;
    fullAmount: string;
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
            <ul aria-label="Todos los negocios" className="divide-y rounded-2xl bg-card ring-1 ring-border">
              {listed.map((r) => (
                <BusinessItem key={r.id} row={r} />
              ))}
            </ul>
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
  return (
    <li className="flex flex-col gap-4 rounded-2xl bg-card p-5 ring-1 ring-warning/40" aria-label={`Pago pendiente de ${row.name}`}>
      <div className="flex items-start justify-between gap-3">
        <BusinessName row={row} />
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-medium text-warning">
          <Clock className="size-3" aria-hidden="true" />
          {p.since ? `Desde el ${p.since}` : "Pendiente"}
        </span>
      </div>

      <p className="text-sm">
        {p.kind === "diferencia" ? (
          <>
            Pasa de <span className="font-semibold">{row.planLabel}</span> a{" "}
            <span className="font-semibold">{p.planLabel}</span>. Diferencia:{" "}
            <span className="font-semibold">{p.amount}</span> (mantiene el vencimiento del {p.until}).
          </>
        ) : p.kind === "al-vencer" ? (
          <>
            Baja de <span className="font-semibold">{row.planLabel}</span> a{" "}
            <span className="font-semibold">{p.planLabel}</span> ({p.amount}). Confirmalo cuando te pague, al vencer el{" "}
            {p.until}.
          </>
        ) : (
          <>
            Pidió el plan <span className="font-semibold">{p.planLabel}</span>:{" "}
            <span className="font-semibold">{p.amount}</span> por mes. Ahora: {row.status.label.toLowerCase()}.
          </>
        )}
      </p>

      <div className="flex flex-wrap gap-2">
        {p.kind === "diferencia" ? (
          <>
            <ActionButton
              label={`Confirmar diferencia · ${p.amount}`}
              primary
              run={() => confirmPayment(row.id, "diferencia")}
            />
            <ActionButton label={`Confirmar mes completo · ${p.fullAmount}`} run={() => confirmPayment(row.id, "mes")} />
          </>
        ) : (
          <ActionButton label={`Confirmar pago · ${p.amount}`} primary run={() => confirmPayment(row.id, "mes")} />
        )}
        <ActionButton label="Cancelar pedido" quiet run={() => cancelRequest(row.id)} />
      </div>
    </li>
  );
}

function BusinessItem({ row }: { row: AdminRow }) {
  const [editing, setEditing] = useState(false);
  return (
    <li className="flex flex-col gap-3 px-5 py-4" aria-label={row.name}>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-col gap-1.5">
          <BusinessName row={row} />
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-raised px-2.5 py-0.5 font-medium">{row.planLabel}</span>
            <span className={cn("rounded-full px-2.5 py-0.5 font-medium", TONES[row.status.tone])}>{row.status.label}</span>
            {row.pending && (
              <span className="rounded-full bg-warning-soft px-2.5 py-0.5 font-medium text-warning">
                Pidió {row.pending.planLabel}
              </span>
            )}
          </div>
          <Usage usage={row.usage} />
        </div>
        <div className="flex flex-wrap gap-2 md:justify-end">
          {row.canExtend && <ActionButton label="+7 días" run={() => extendAccess(row.id, 7)} />}
          <ActionButton
            label={row.renewAmount ? `Registrar pago de 1 mes · ${row.renewAmount}` : "Registrar pago de 1 mes"}
            run={() => confirmPayment(row.id, "mes")}
          />
          <Button type="button" size="sm" variant="ghost" aria-expanded={editing} onClick={() => setEditing((v) => !v)}>
            {editing ? "Cerrar" : "Editar"}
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
      className="flex flex-col gap-3 rounded-xl bg-raised/60 p-4 sm:flex-row sm:flex-wrap sm:items-end"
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
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Plan</span>
        <select
          value={plan}
          onChange={(e) => setPlan(e.target.value as Plan)}
          className="h-9 rounded-md border bg-card px-2 text-sm"
        >
          {(Object.keys(PLAN_LABELS) as Plan[]).map((p) => (
            <option key={p} value={p}>
              {PLAN_LABELS[p]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Vence el</span>
        <Input
          type="date"
          value={until}
          disabled={noExpiry}
          required={!noExpiry}
          onChange={(e) => setUntil(e.target.value)}
          className="h-9 w-44 bg-card"
        />
      </label>
      <label className="flex h-9 items-center gap-2 text-sm">
        <input type="checkbox" checked={noExpiry} onChange={(e) => setNoExpiry(e.target.checked)} className="size-4" />
        Sin vencimiento
      </label>
      <div className="flex gap-2 sm:ml-auto">
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" size="sm" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />} Guardar
        </Button>
      </div>
      <p className="w-full text-xs text-muted-foreground">
        No anota un pago: para cobrar usá “Registrar pago”. Sin vencimiento no le aparece la prueba ni el aviso de vencer.
      </p>
      {error && (
        <p role="alert" className="w-full text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}

function Usage({ usage: u }: { usage: AdminRow["usage"] }) {
  const parts = [
    `${u.last30} ${u.last30 === 1 ? "turno" : "turnos"} en 30 días${u.online30 ? ` (${u.online30} online)` : ""}`,
    `${u.total} en total`,
    u.services === 0 ? "sin servicios" : `${u.services} ${u.services === 1 ? "servicio" : "servicios"}`,
    u.lastSeen === "nunca" ? "nunca entró" : `entró ${u.lastSeen}`,
  ];
  return <p className="text-xs text-muted-foreground">{parts.join(" · ")}</p>;
}

function BusinessName({ row }: { row: AdminRow }) {
  return (
    <div className="min-w-0">
      <p className="truncate font-semibold">{row.name}</p>
      <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
        <a href={`/${row.slug}`} target="_blank" rel="noopener noreferrer" className="hover:text-foreground hover:underline">
          /{row.slug}
        </a>
        {(row.ownerName || row.ownerEmail) && <span aria-hidden="true">·</span>}
        <span className="truncate">{row.ownerName ?? row.ownerEmail}</span>
        {row.whatsappHref && (
          <a
            href={row.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-success hover:underline"
          >
            <MessageCircle className="size-3.5" aria-hidden="true" />
            WhatsApp
          </a>
        )}
      </p>
      {row.ownerName && row.ownerEmail && <p className="truncate text-xs text-muted-foreground">{row.ownerEmail}</p>}
    </div>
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
