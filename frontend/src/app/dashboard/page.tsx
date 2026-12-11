import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, CalendarDays, Check, Clock, Globe, Wallet } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

import { cn } from "@/lib/utils";
import { DEFAULT_TIMEZONE, PUBLIC_SITE_DOMAIN } from "@/lib/config";
import { getBusinessSettings, requireBusiness } from "@/lib/auth/dal";
import { MEMBER_COLORS } from "@/lib/business/members";
import { WEEKDAYS } from "@/lib/schedule/constants";
import { getTodaySchedule, getWeekHours, todayLabel } from "@/lib/schedule/data";
import { weeklyTotal } from "@/lib/schedule/week";
import { getServices } from "@/lib/services/data";
import { getAgenda, getClientActivity, getPendingOnline, hasAnyAppointment } from "@/lib/agenda/data";
import { getIncome } from "@/lib/income/data";
import { formatPYG } from "@/lib/format";
import { todayYMD } from "@/lib/time/zone";
import { BookingLinkCard } from "./booking-link-card";
import { HomeToday } from "./home-today";
import { HomeActionsProvider, NewAppointmentButton } from "./home-actions";
import { PendingOnline } from "./pending-online";
import { ClientActivity } from "./client-activity";
import { InstallApp } from "@/components/pwa/install-app";
import { MessageTemplatesProvider } from "@/components/appointments/message-templates";
import { NO_CUSTOM_TEMPLATES } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Inicio" };

export default function DashboardPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      {/* Lee sesión y negocio: con cacheComponents va dentro de Suspense. */}
      <Suspense fallback={<HomeSkeleton />}>
        <Home />
      </Suspense>
    </div>
  );
}

function greeting(timeZone: string) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone }).format(new Date()),
  );
  if (hour < 12) return "Buen día";
  if (hour < 20) return "Buenas tardes";
  return "Buenas noches";
}

type Step = { label: string; hint: string; done: boolean; href?: string };

async function Home() {
  const { business, member } = await requireBusiness();
  const todayDate = todayYMD(business.timezone);
  const [services, week, today, [agendaToday], anyAppointment, settings, pendingOnline, clientActivity] = await Promise.all([
    getServices(),
    getWeekHours(member.id),
    getTodaySchedule(member.id),
    getAgenda(todayDate, 1),
    hasAnyAppointment(),
    getBusinessSettings(),
    getPendingOnline(),
    getClientActivity(),
  ]);
  // Tira "Hoy cobraste…": solo dueño/admin (ellos ven los ingresos).
  const seesIncome = member.role === "owner" || member.role === "admin";
  const todayIncome = seesIncome ? await getIncome(todayDate, todayDate) : null;
  const firstName = member.displayName.split(" ")[0];
  const publicUrl = `${PUBLIC_SITE_DOMAIN}/${business.slug}`;

  const activeServices = services.filter((s) => s.isActive).length;
  const hasHours = WEEKDAYS.some((d) => week[d.value].length > 0);

  const steps: Step[] = [
    { label: "Creá tu negocio", hint: business.name, done: true },
    {
      label: "Elegí tu nombre y color de agenda",
      hint: "Así te ven tus clientes al reservar",
      done: member.color !== MEMBER_COLORS[0].value,
      href: "/dashboard/profesionales",
    },
    {
      label: "Cargá tus servicios",
      hint: services.length
        ? `${activeServices} servicio${activeServices === 1 ? "" : "s"} visible${activeServices === 1 ? "" : "s"} para reservar`
        : "Duración y precio de lo que ofrecés",
      done: services.length > 0,
      href: "/dashboard/servicios",
    },
    {
      label: "Definí tus horarios",
      hint: hasHours ? `${weeklyTotal(week)} por semana` : "Días y horas de atención",
      done: hasHours,
      href: "/dashboard/horarios",
    },
    {
      label: "Cargá tu primer turno",
      hint: anyAppointment ? "Ya estás usando tu agenda" : "Desde la Agenda o con “Nuevo turno”",
      done: anyAppointment,
      href: "/dashboard/agenda",
    },
    {
      label: "Compartí tu link de reservas",
      hint: settings?.bookingLinkSharedAt ? "Ya lo compartiste" : "Copialo o mandalo por WhatsApp",
      done: !!settings?.bookingLinkSharedAt,
      href: "#tu-pagina",
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  // Con todos los pasos hechos, la tarjeta ya no aporta: se oculta.
  const setupComplete = doneCount === steps.length;

  // Estado de la página de reservas.
  const missing = [!activeServices && "tus servicios", !hasHours && "tus horarios"].filter(Boolean).join(" y ");
  const pageStatus = missing
    ? { tone: "setup" as const, text: `Para que te puedan reservar, cargá ${missing}.` }
    : settings && !settings.bookingEnabled
      ? { tone: "paused" as const, text: "Pausaste las reservas online. Podés activarlas en Configuración." }
      : { tone: "live" as const, text: "Tus clientes ya pueden reservar acá, sin escribirte por WhatsApp." };

  // Estado de hoy para la tarjeta "Hoy".
  const allDayBlock = today.blocks.find((b) => b.allDay);
  const todayCount = agendaToday.appointments.length;
  const todayPending = agendaToday.appointments.filter((a) => a.status === "pending").length;
  const hoursText = !hasHours
    ? null
    : allDayBlock
      ? `No atendés · ${allDayBlock.label}`
      : today.open.length
        ? today.open.map((r) => `${r.start}–${r.end}`).join(" · ")
        : "Hoy está cerrado";
  const activeServicesText = `${activeServices} servicio${activeServices === 1 ? "" : "s"}`;
  const serviceOptions = services
    .filter((s) => s.isActive)
    .map((s) => ({ id: s.id, name: s.name, durationMinutes: s.durationMinutes, price: s.price, priceType: s.priceType }));

  return (
    <MessageTemplatesProvider templates={settings?.messageTemplates ?? NO_CUSTOM_TEMPLATES}>
      <HomeActionsProvider services={serviceOptions} today={todayDate}>
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-primary">Resumen del día · {business.name}</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              {greeting(business.timezone || DEFAULT_TIMEZONE)}, {firstName}
            </h2>
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            <Link
              href="/dashboard/agenda"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line-strong bg-card px-4 text-sm font-medium transition-colors hover:bg-inset"
            >
              <CalendarDays className="size-4 text-muted-foreground" /> Ver agenda
            </Link>
            <NewAppointmentButton />
          </div>
        </section>

        {/* Resumen: turnos de hoy, horario y reservas online. */}
        <section aria-label="Resumen de hoy" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          <Kpi label="Turnos de hoy" icon={CalendarDays}>
            <p className="text-3xl font-semibold font-mono tabular">{todayCount}</p>
            <p className={cn("text-sm", todayPending ? "font-medium text-primary" : "text-muted-foreground")}>
              {todayPending ? `${todayPending} por confirmar` : todayCount ? "Todos confirmados" : "Sin turnos todavía"}
            </p>
          </Kpi>
          <Kpi label="Horario de atención" icon={Clock} className="hidden sm:flex">
            {hoursText ? (
              <p className={cn("font-mono text-[15px] leading-relaxed tabular", allDayBlock && "font-sans text-warning")}>
                {hoursText}
              </p>
            ) : (
              <Link href="/dashboard/horarios" className="text-sm font-medium text-primary hover:underline">
                Cargá tus horarios →
              </Link>
            )}
            <p className="text-sm text-muted-foreground">Hoy</p>
          </Kpi>
          <Kpi label="Reservas online" icon={Globe}>
            <span
              className={cn(
                "w-fit rounded-full px-2.5 py-1 text-xs font-semibold",
                pageStatus.tone === "live"
                  ? "bg-success-soft text-success"
                  : pageStatus.tone === "paused"
                    ? "bg-warning-soft text-warning"
                    : "bg-raised text-secondary-foreground",
              )}
            >
              ● {pageStatus.tone === "live" ? "Activa" : pageStatus.tone === "paused" ? "Pausada" : "Falta configurar"}
            </span>
            <p className="text-sm text-muted-foreground">
              {/* Celular: no entra la tarjeta del horario; va acá, corto ("08–12 · 14–19"). */}
              <span className="font-mono tabular sm:hidden">
                {hoursText && !allDayBlock && today.open.length
                  ? today.open.map((r) => `${r.start.replace(":00", "")}–${r.end.replace(":00", "")}`).join(" · ")
                  : activeServicesText}
              </span>
              <span className="hidden sm:inline">
                {pageStatus.tone === "live" ? "24 h · " : ""}
                {activeServicesText}
              </span>
            </p>
          </Kpi>
        </section>

        <NewAppointmentButton className="h-12 w-full text-[15px] sm:hidden" />

        {/* Lo que hicieron los clientes desde su link "Mi turno". */}
        <ClientActivity items={clientActivity} today={todayDate} />

        {/* Reservas que hicieron los clientes y esperan confirmación. */}
        <PendingOnline
          items={pendingOnline.items}
          total={pendingOnline.total}
          businessName={business.name}
          today={todayDate}
        />

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            {/* Turnos de hoy: en curso, próximos y atendidos (con acciones rápidas). */}
            <HomeToday
              day={agendaToday}
              dateLabel={todayLabel(business.timezone)}
              timeZone={business.timezone}
              today={todayDate}
              businessName={business.name}
              hours={{ hasHours, open: today.open, allDayBlock: allDayBlock?.label ?? null }}
            />

            {todayIncome && (todayIncome.total > 0 || todayIncome.unpaid.length > 0) && (
              <Link
                href="/dashboard/ingresos?periodo=hoy"
                className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-card px-4 py-3.5 text-sm ring-1 ring-border transition-colors hover:bg-inset"
              >
                <span className="flex items-center gap-2">
                  <Wallet className="size-4 text-primary" />
                  Hoy cobraste <span className="font-semibold font-mono tabular">{formatPYG(todayIncome.total)}</span>
                  <span className="text-muted-foreground">
                    · {todayIncome.paymentsCount} cobro{todayIncome.paymentsCount === 1 ? "" : "s"}
                  </span>
                </span>
                {todayIncome.unpaid.length > 0 && (
                  <span className="text-warning">
                    Falta cobrar <span className="font-mono tabular">{formatPYG(todayIncome.unpaidTotal)}</span>
                  </span>
                )}
                <ArrowRight className="ml-auto size-4 text-muted-foreground" />
              </Link>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            {!setupComplete && (
              <Card>
                <CardContent className="flex flex-col gap-4">
                  <div>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-[15px] font-semibold">Primeros pasos</h3>
                      <span className="text-xs text-muted-foreground font-mono tabular">
                        {doneCount}/{steps.length}
                      </span>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-inset">
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-500"
                        style={{ width: `${(doneCount / steps.length) * 100}%` }}
                      />
                    </div>
                  </div>

                  <ol className="flex flex-col">
                    {steps.map((step) => {
                      const body = (
                        <>
                          <span
                            className={cn(
                              "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs",
                              step.done ? "border-primary bg-primary text-primary-foreground" : "border-line-strong text-faint",
                            )}
                            aria-hidden="true"
                          >
                            {step.done && <Check className="size-3.5" strokeWidth={3} />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span
                              className={cn(
                                "block text-sm",
                                step.done ? "text-muted-foreground line-through decoration-faint" : "font-medium",
                              )}
                            >
                              {step.label}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">{step.hint}</span>
                          </span>
                          {step.href && !step.done && <ArrowRight className="size-4 text-muted-foreground" />}
                        </>
                      );
                      const className = "flex items-center gap-3 rounded-lg px-2 py-2.5 -mx-2";
                      return (
                        <li key={step.label}>
                          {step.href && !step.done ? (
                            <Link href={step.href} className={cn(className, "transition-colors hover:bg-inset")}>
                              {body}
                            </Link>
                          ) : (
                            <div className={className}>{body}</div>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </CardContent>
              </Card>
            )}

            <BookingLinkCard
              businessName={business.name}
              slug={business.slug}
              displayUrl={publicUrl}
              status={pageStatus}
              shared={!!settings?.bookingLinkSharedAt}
            />

            <InstallApp />
          </div>
        </div>
      </HomeActionsProvider>
    </MessageTemplatesProvider>
  );
}

/** Tarjeta de resumen (arriba del inicio). */
function Kpi({
  label,
  icon: Icon,
  className,
  children,
}: {
  label: string;
  icon: React.ElementType;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 rounded-xl bg-card p-4 ring-1 ring-border sm:p-5", className)}>
      <p className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        {label}
        <Icon className="size-4 text-faint" aria-hidden="true" />
      </p>
      {children}
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-5" aria-busy="true">
      <div className="flex flex-col gap-2">
        <div className="h-3.5 w-40 rounded bg-raised" />
        <div className="h-8 w-64 rounded bg-raised" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="h-28 rounded-xl bg-card ring-1 ring-border" />
        <div className="hidden h-28 rounded-xl bg-card ring-1 ring-border sm:block" />
        <div className="h-28 rounded-xl bg-card ring-1 ring-border" />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="h-80 rounded-xl bg-card ring-1 ring-border" />
        <div className="h-56 rounded-xl bg-card ring-1 ring-border" />
      </div>
    </div>
  );
}
