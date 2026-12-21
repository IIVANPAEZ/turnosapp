import type { Metadata } from "next";
import { Suspense } from "react";
import { getBusinessSettings, requireBusiness } from "@/lib/auth/dal";
import { MessageTemplatesProvider } from "@/components/appointments/message-templates";
import { planFeatures } from "@/lib/plans";
import { NO_CUSTOM_TEMPLATES } from "@/lib/whatsapp";
import { getAgenda } from "@/lib/agenda/data";
import { getServices } from "@/lib/services/data";
import { addDays, isYMD, longDayLabel, MONTHS_SHORT, shortDayLabel, startOfWeek, todayYMD, weekRangeLabel } from "@/lib/time/zone";
import type { AgendaView as View } from "./agenda-toolbar";
import { AgendaScreen } from "./agenda-screen";

export const metadata: Metadata = { title: "Agenda" };

export default function AgendaPage({ searchParams }: PageProps<"/dashboard/agenda">) {
  return (
    <div className="mx-auto max-w-6xl">
      {/* Lee sesión, negocio y la fecha de la URL: con cacheComponents va dentro de Suspense. */}
      <Suspense fallback={<AgendaSkeleton />}>
        <AgendaContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AgendaContent({ searchParams }: Pick<PageProps<"/dashboard/agenda">, "searchParams">) {
  const [{ business }, params] = await Promise.all([requireBusiness(), searchParams]);
  const tz = business.timezone;
  const today = todayYMD(tz);

  // Semana por defecto (pedido del usuario); "Día" solo si se pide (links de un día puntual).
  const view: View = params.vista === "dia" ? "dia" : "semana";
  const date = isYMD(params.fecha) ? params.fecha : today;
  const from = view === "semana" ? startOfWeek(date) : date;
  const step = view === "semana" ? 7 : 1;

  const [days, services, settings] = await Promise.all([getAgenda(from, step), getServices(), getBusinessSettings()]);
  const currentYear = Number(today.slice(0, 4));

  return (
    <MessageTemplatesProvider templates={settings?.messageTemplates ?? NO_CUSTOM_TEMPLATES} features={planFeatures(business.plan)}>
      <AgendaScreen
        toolbar={{
          date,
          view,
          title: view === "semana" ? weekRangeLabel(from) : longDayLabel(date, currentYear),
          shortTitle:
            view === "semana" ? shortWeekLabel(from) : `${shortDayLabel(date)} ${MONTHS_SHORT[Number(date.slice(5, 7)) - 1]}`,
          prev: addDays(from, -step),
          next: addDays(from, step),
          today,
          isCurrent: view === "semana" ? startOfWeek(today) === from : date === today,
        }}
        days={days}
        view={view}
        // ?turno=<id>: abre ese turno al entrar (ej. desde una reserva online del Inicio).
        initialOpenId={typeof params.turno === "string" && /^[0-9a-f-]{36}$/i.test(params.turno) ? params.turno : null}
        timeZone={tz}
        today={today}
        businessName={business.name}
        // Solo servicios activos: los pausados no se ofrecen al cargar turnos.
        services={services
          .filter((s) => s.isActive)
          .map((s) => ({ id: s.id, name: s.name, durationMinutes: s.durationMinutes, price: s.price, priceType: s.priceType }))}
      />
    </MessageTemplatesProvider>
  );
}

/** "16 – 22 nov" · "30 nov – 6 dic" */
function shortWeekLabel(monday: string) {
  const sunday = addDays(monday, 6);
  const m1 = MONTHS_SHORT[Number(monday.slice(5, 7)) - 1];
  const m2 = MONTHS_SHORT[Number(sunday.slice(5, 7)) - 1];
  const d1 = Number(monday.slice(8, 10));
  const d2 = Number(sunday.slice(8, 10));
  return m1 === m2 ? `${d1} – ${d2} ${m2}` : `${d1} ${m1} – ${d2} ${m2}`;
}

function AgendaSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-5" aria-busy="true">
      <div className="flex items-center gap-2">
        <div className="size-9 rounded-lg bg-raised" />
        <div className="h-9 w-16 rounded-lg bg-raised" />
        <div className="size-9 rounded-lg bg-raised" />
        <div className="ml-2 h-6 w-56 rounded bg-raised" />
      </div>
      <div className="h-140 rounded-xl bg-card" />
    </div>
  );
}
