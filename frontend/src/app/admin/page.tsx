import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Brand } from "@/components/layout/brand";
import { AdminList, type AdminPaymentRow, type AdminRow } from "@/components/admin/admin-list";
import { followUp, followUpMessage, timeAgo } from "@/lib/admin/follow-up";
import { summarize } from "@/lib/admin/summary";
import { requireUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import {
  accessInfo,
  billingPer,
  formatGs,
  formatShortDate,
  monthsLabel,
  parsePaidPlan,
  paymentQuote,
  PLAN_LABELS,
  parseBilling,
  planPrice,
} from "@/lib/plans";
import { whatsAppLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Administración", robots: { index: false, follow: false } };

/**
 * Administración de TurnoPy: resumen, pagos pendientes, todos los negocios e historial de pagos.
 * Solo para los usuarios de private.platform_admins: a cualquier otro la base le responde 42501
 * y la página contesta "no encontrada", como si no existiera.
 */
export default function AdminPage() {
  return (
    <main className="flex min-h-screen flex-col items-center gap-8 px-4 py-8 sm:py-12">
      <div className="flex w-full max-w-5xl items-center justify-between gap-4">
        <Brand subtitle="Administración" />
        <Link href="/dashboard" className="text-sm font-medium text-muted-foreground hover:text-foreground">
          Ir a mi panel
        </Link>
      </div>
      <Suspense fallback={<AdminSkeleton />}>
        <AdminContent />
      </Suspense>
    </main>
  );
}

async function AdminContent() {
  await requireUser();
  const supabase = await createClient();
  const [{ data, error }, payments] = await Promise.all([
    supabase.rpc("admin_businesses"),
    supabase.rpc("admin_payments"),
  ]);
  if (error || payments.error) {
    if (error?.code === "42501" || payments.error?.code === "42501") notFound();
    throw new Error(`No se pudieron leer los datos: ${(error ?? payments.error)!.message}`);
  }

  const rows = data.map((b): AdminRow => {
    const access = accessInfo(b.access_until, b.last_paid_at);
    const requested = parsePaidPlan(b.requested_plan);
    const billing = b.billing == null ? null : parseBilling(b.billing);
    const requestedBilling = parseBilling(b.requested_billing);
    const quote = requested ? paymentQuote(requested, requestedBilling, { plan: b.plan, access, billing }) : null;
    const until = access.until ? formatShortDate(access.until) : null;
    const days = access.daysLeft === 1 ? "1 día" : `${access.daysLeft} días`;
    const renewPlan = parsePaidPlan(b.requested_plan ?? b.plan);
    const phone = b.owner_phone ?? b.business_whatsapp;
    const kind = followUp(b);

    return {
      id: b.id,
      name: b.name,
      slug: b.slug,
      plan: b.plan,
      planLabel: PLAN_LABELS[b.plan],
      untilDate: b.access_until ? isoDatePY(b.access_until) : null,
      ownerName: b.owner_name,
      ownerEmail: b.owner_email,
      followUp: kind,
      whatsappHref: whatsAppLink(
        phone,
        followUpMessage(kind, {
          ownerName: b.owner_name,
          businessName: b.name,
          planLabel: PLAN_LABELS[b.plan],
          requestedLabel: requested ? PLAN_LABELS[requested] : null,
          until,
          isTrial: access.isTrial,
        }),
      ),
      usage: {
        last30: b.appointments_30d,
        online30: b.online_30d,
        total: b.appointments_total,
        services: b.services_active,
        lastSeen: timeAgo(b.last_seen_at),
      },
      status:
        until == null
          ? { label: "Sin vencimiento", tone: "neutral" }
          : access.expired
            ? { label: access.isTrial ? "Prueba vencida" : `Vencido el ${until}`, tone: "danger" }
            : access.isTrial
              ? { label: `Prueba · quedan ${days}`, tone: access.daysLeft! <= 3 ? "warning" : "info" }
              : { label: `Activo hasta el ${until}`, tone: "success" },
      pending:
        requested && quote
          ? {
              planLabel: PLAN_LABELS[requested],
              since: b.plan_requested_at ? formatShortDate(b.plan_requested_at) : null,
              kind: quote.kind,
              per: billingPer(quote.billing),
              months: quote.months ? monthsLabel(quote.months) : null,
              amount: formatGs(quote.amount),
              fullAmount: formatGs(planPrice(requested, "mensual")),
              yearAmount: formatGs(planPrice(requested, "anual")),
              until,
            }
          : null,
      canExtend: until != null,
      renewAmount: renewPlan ? formatGs(planPrice(renewPlan, "mensual")) : null,
      renewYearAmount: renewPlan ? formatGs(planPrice(renewPlan, "anual")) : null,
    };
  });

  const paymentRows = payments.data.map(
    (p): AdminPaymentRow => ({
      id: p.id,
      date: formatShortDate(p.created_at),
      businessName: p.business_name,
      slug: p.slug,
      planLabel: PLAN_LABELS[p.plan],
      modeLabel: p.mode === "diferencia" ? "Diferencia" : p.mode === "anual" ? "Año completo" : "Mes completo",
      amount: p.amount == null ? "—" : formatGs(p.amount),
      undone: p.undone_at != null,
      canUndo: p.can_undo,
    }),
  );

  return <AdminList rows={rows} payments={paymentRows} summary={summarize(data, payments.data)} />;
}

/** "2027-01-18" (día en Paraguay), para el campo de fecha del editor. */
function isoDatePY(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Asuncion" }).format(new Date(iso));
}

function AdminSkeleton() {
  return (
    <div className="flex w-full max-w-5xl animate-pulse flex-col gap-6" aria-busy="true">
      <div className="h-8 w-1/3 rounded bg-raised" />
      <div className="h-40 rounded-2xl bg-card ring-1 ring-border" />
      <div className="h-80 rounded-2xl bg-card ring-1 ring-border" />
    </div>
  );
}
