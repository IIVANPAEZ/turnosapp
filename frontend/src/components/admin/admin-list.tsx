"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Clock, Loader2, MessageCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirmPayment, extendAccess, type AdminResult } from "@/lib/admin/actions";
import { cn } from "@/lib/utils";

export type AdminRow = {
  id: string;
  name: string;
  slug: string;
  planLabel: string;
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
  canExtend: boolean;
  /** Precio del mes que se registra con "Registrar pago" (null = Empresa, sin precio fijo). */
  renewAmount: string | null;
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

export function AdminList({ rows }: { rows: AdminRow[] }) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return rows;
    return rows.filter((r) =>
      [r.name, r.slug, r.ownerName ?? "", r.ownerEmail ?? ""].some((field) => fold(field).includes(q)),
    );
  }, [rows, query]);
  const pending = shown.filter((r) => r.pending);

  return (
    <div className="flex w-full max-w-5xl flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Administración</h1>
          <p className="mt-1 text-muted-foreground">
            {rows.length} {rows.length === 1 ? "negocio" : "negocios"} ·{" "}
            {rows.filter((r) => r.pending).length} con pago pendiente
          </p>
        </div>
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

      <section aria-labelledby="todos" className="flex flex-col gap-3">
        <h2 id="todos" className="text-lg font-semibold">
          Todos los negocios
        </h2>
        {shown.length === 0 ? (
          <p className="rounded-2xl bg-card px-5 py-6 text-sm text-muted-foreground ring-1 ring-border">
            Ningún negocio coincide con “{query}”.
          </p>
        ) : (
          <ul className="divide-y rounded-2xl bg-card ring-1 ring-border">
            {shown.map((r) => (
              <BusinessItem key={r.id} row={r} />
            ))}
          </ul>
        )}
      </section>
    </div>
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
      </div>
    </li>
  );
}

function BusinessItem({ row }: { row: AdminRow }) {
  return (
    <li className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between" aria-label={row.name}>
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
      </div>
      <div className="flex flex-wrap gap-2 md:justify-end">
        {row.canExtend && <ActionButton label="+7 días" run={() => extendAccess(row.id, 7)} />}
        <ActionButton
          label={row.renewAmount ? `Registrar pago de 1 mes · ${row.renewAmount}` : "Registrar pago de 1 mes"}
          run={() => confirmPayment(row.id, "mes")}
        />
      </div>
    </li>
  );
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
function ActionButton({ label, primary, run }: { label: string; primary?: boolean; run: () => Promise<AdminResult> }) {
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
        variant={armed ? "default" : primary ? "default" : "outline"}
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
