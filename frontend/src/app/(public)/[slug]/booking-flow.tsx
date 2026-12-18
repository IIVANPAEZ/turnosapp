"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { DirectionsLink } from "@/components/business/directions-link";
import Link from "next/link";
import { AlertCircle, CalendarCheck2, CalendarPlus, Check, ChevronRight, Clock, Loader2, MapPin, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDuration, formatPYG } from "@/lib/format";
import type { PublicService } from "@/lib/public/data";
import { bookAppointment, fetchPublicAvailability, type BookingResult } from "@/lib/public/actions";
import { buildIcs, downloadIcs } from "@/lib/public/ics";
import { addDays, MONTHS_LONG, startOfWeek, WEEKDAYS_LONG, WEEKDAYS_SHORT, weekdayOf } from "@/lib/time/zone";
import { relativeDay, whatsAppLink } from "@/lib/whatsapp";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BarButton, BottomBar, DateBadge, PublicColumns, StepCard, StepProgress, WeekPicker } from "@/components/public/booking-parts";

export type BookingBusiness = {
  name: string;
  slug: string;
  timezone: string;
  whatsapp: string | null;
  place: string | null;
  mapsUrl: string | null;
};

type BookingFlowProps = {
  business: BookingBusiness;
  services: PublicService[];
  /** "YYYY-MM-DD" de hoy en la zona del negocio */
  today: string;
  maxDays: number;
  /** Datos del negocio para la columna izquierda en pantalla grande (en el celular van arriba). */
  aside: React.ReactNode;
};

type Stage = "pick" | "details" | "done";
type Booked = Extract<BookingResult, { ok: true }> & { name: string };

/** Nombre y celular se recuerdan en este navegador para la próxima reserva. */
const STORAGE_KEY = "turnosapp:cliente";

const longDay = (d: string) =>
  `${WEEKDAYS_LONG[weekdayOf(d)]} ${Number(d.slice(8, 10))} de ${MONTHS_LONG[Number(d.slice(5, 7)) - 1]}`;

export function BookingFlow({ business, services, today, maxDays, aside }: BookingFlowProps) {
  const [stage, setStage] = useState<Stage>("pick");
  const [serviceId, setServiceId] = useState<string | null>(services.length === 1 ? services[0].id : null);
  const service = services.find((s) => s.id === serviceId) ?? null;
  const [slotsByDay, setSlotsByDay] = useState<Record<string, string[]>>({});
  // Semanas ya cargadas (0 = esta semana). Semana elegida con las flechas (null = automática).
  const [loadedWeeks, setLoadedWeeks] = useState<Record<number, true>>({});
  const [chosenWeek, setChosenWeek] = useState<number | null>(null);
  const [loading, startLoading] = useTransition();
  // Semanas pidiéndose ahora, y "generación" de la búsqueda: si cambia (otro servicio,
  // reinicio), las respuestas viejas se ignoran.
  const inFlight = useRef(new Set<number>());
  const generation = useRef(0);
  const [day, setDay] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [booked, setBooked] = useState<Booked | null>(null);
  // Paso 1 abierto de nuevo con "Cambiar" (con un servicio ya elegido).
  const [editingService, setEditingService] = useState(false);
  // Enviando la reserva (el botón está en la barra de abajo, el formulario en el paso 3).
  const [submitting, setSubmitting] = useState(false);

  // Semanas de lunes a domingo, desde la de hoy hasta el último día reservable.
  const firstMonday = startOfWeek(today);
  const lastAllowed = addDays(today, maxDays);
  const maxWeek = Math.floor((Date.parse(lastAllowed) - Date.parse(firstMonday)) / (7 * 86_400_000));
  const weekDays = (w: number) => Array.from({ length: 7 }, (_, i) => addDays(firstMonday, w * 7 + i));
  const weekHasSlots = (w: number) => weekDays(w).some((d) => (slotsByDay[d]?.length ?? 0) > 0);

  // Semana automática: la primera con lugar (mientras se van cargando, la última cargada).
  let autoWeek = 0;
  let searching = false;
  for (let w = 0; w <= maxWeek; w++) {
    autoWeek = w;
    if (!loadedWeeks[w]) {
      searching = true;
      autoWeek = Math.max(0, w - 1);
      break;
    }
    if (weekHasSlots(w)) break;
  }
  const week = chosenWeek ?? autoWeek;
  const days = weekDays(week);

  /** Lleva la pantalla a un paso (después de pintarlo). */
  const scrollTo = (anchor: string) =>
    setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);

  const goTo = (next: Stage, anchor?: string) => {
    setStage(next);
    // Después de pintar el paso nuevo: arriba de todo, o a la sección indicada.
    setTimeout(() => {
      const el = anchor ? document.getElementById(anchor) : null;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      else window.scrollTo({ top: 0, behavior: "smooth" });
    }, 50);
  };

  // Al cambiar de servicio se empieza de cero.
  const pickService = (id: string) => {
    setEditingService(false);
    scrollTo("paso-2");
    if (id === serviceId) return;
    setServiceId(id);
    resetSlots();
    setChosenWeek(null);
    setDay(null);
    setTime(null);
    setSlotError(null);
  };

  // Vuelve a pedir los horarios (por ejemplo, si se ocupó uno mientras completaba los datos).
  function resetSlots() {
    setSlotsByDay({});
    setLoadedWeeks({});
    inFlight.current.clear();
    generation.current++;
  }

  // Carga la semana que se ve y la siguiente (para que pasar sea instantáneo); si todavía
  // se busca la primera semana con lugar, también la próxima sin cargar.
  useEffect(() => {
    if (!serviceId) return;
    const wanted = [week, week + 1];
    if (chosenWeek === null && searching) wanted.push(autoWeek + 1);
    const missing = wanted.filter((w) => w >= 0 && w <= maxWeek && !loadedWeeks[w] && !inFlight.current.has(w));
    if (!missing.length) return;
    const gen = generation.current;
    for (const w of missing) {
      inFlight.current.add(w);
      const from = weekDays(w)[0] < today ? today : weekDays(w)[0];
      const to = weekDays(w)[6] > lastAllowed ? lastAllowed : weekDays(w)[6];
      const count = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
      startLoading(async () => {
        const result = count > 0 ? await fetchPublicAvailability(business.slug, serviceId, from, count) : [];
        if (gen !== generation.current) return; // respuesta de una búsqueda vieja
        inFlight.current.delete(w);
        const next: Record<string, string[]> = {};
        for (let i = 0; i < count; i++) next[addDays(from, i)] = [];
        for (const sl of result) (next[sl.day] ??= []).push(sl.slot);
        setSlotsByDay((prev) => ({ ...prev, ...next }));
        setLoadedWeeks((prev) => ({ ...prev, [w]: true }));
      });
    }
    // weekDays depende de firstMonday (derivado de today).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId, business.slug, today, lastAllowed, week, chosenWeek, searching, autoWeek, maxWeek, loadedWeeks]);

  // Elige solo el primer día con lugar (si todavía no se eligió ninguno).
  const firstAvailable = days.find((d) => (slotsByDay[d]?.length ?? 0) > 0) ?? null;
  const selectedDay = day ?? firstAvailable;
  const daySlots = selectedDay ? (slotsByDay[selectedDay] ?? []) : [];
  const morning = daySlots.filter((s) => s < "13:00");
  const afternoon = daySlots.filter((s) => s >= "13:00");
  const weekLoaded = !!loadedWeeks[week];
  const noSlotsThisWeek = weekLoaded && !firstAvailable && !(chosenWeek === null && searching);
  const ready = !!service && !!selectedDay && !!time;

  // El horario se ocupó mientras el cliente completaba sus datos: vuelve a elegir con horarios frescos.
  const onSlotLost = (message: string) => {
    setSlotError(message);
    setTime(null);
    resetSlots();
    goTo("pick", "paso-horario");
  };

  const restart = () => {
    setBooked(null);
    setTime(null);
    resetSlots();
    goTo("pick");
  };

  if (stage === "done" && booked && service && selectedDay && time) {
    return (
      <PublicColumns aside={aside}>
        <SuccessScreen
          business={business}
          booked={booked}
          service={service}
          date={selectedDay}
          time={time}
          today={today}
          onRestart={restart}
        />
      </PublicColumns>
    );
  }

  // Un paso a la vez: 1 servicio · 2 día y horario · 3 tus datos.
  const details = stage === "details" && !!service && !!selectedDay && !!time;
  const current = details ? 3 : service && !editingService ? 2 : 1;
  const stateOf = (n: number) => (n === current ? "active" : n < current ? "done" : "todo") as "active" | "done" | "todo";
  const labels = ["Elegí el servicio", "Elegí el día y el horario", "Completá tus datos"];

  // La acción principal: en la barra de abajo (celular) o en "Tu reserva" (pantalla grande); solo se ve una.
  const action = details ? (
    // key distinta: si fuera el mismo <button>, el toque en "Continuar" lo convertiría en submit
    // a mitad del click y el navegador enviaría el formulario (¡reservando sin confirmar!).
    <BarButton key="submit" type="submit" form={FORM_ID} disabled={submitting}>
      {submitting && <Loader2 className="size-4 animate-spin" />}
      {submitting ? "Reservando…" : "Confirmar reserva"}
    </BarButton>
  ) : (
    <BarButton key="continue" type="button" disabled={!ready} onClick={() => goTo("details", "paso-3")}>
      {ready ? "Continuar" : !service || current === 1 ? "Elegí un servicio" : selectedDay ? "Elegí un horario" : "Elegí un día"}
    </BarButton>
  );

  return (
    <PublicColumns
      aside={
        <>
          {aside}
          <ReservationCard
            service={current >= 2 ? service : null}
            date={ready ? selectedDay : null}
            time={ready ? time : null}
            today={today}
          />
        </>
      }
    >
      <StepProgress step={current} total={3} label={labels[current - 1]} />

      {/* 1. Servicio */}
      <StepCard
        id="paso-1"
        n={1}
        title="Elegí el servicio"
        state={stateOf(1)}
        summary={service && <ServiceSummary service={service} />}
        onEdit={
          services.length > 1
            ? () => {
                setEditingService(true);
                setStage("pick");
                scrollTo("paso-1");
              }
            : undefined
        }
      >
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Servicio">
          {services.map((s) => {
            const selected = s.id === serviceId;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => pickService(s.id)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors",
                  selected ? "border-primary bg-primary-soft" : "border-line-strong bg-card hover:border-primary/60 hover:bg-primary-soft/50",
                )}
              >
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border-2",
                    selected ? "border-primary bg-primary text-primary-foreground" : "border-line-strong",
                  )}
                >
                  {selected && <Check className="size-3" strokeWidth={3.5} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{s.name}</span>
                  {s.description && <span className="mt-0.5 block text-sm text-muted-foreground">{s.description}</span>}
                  <span className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Clock className="size-3.5" /> {formatDuration(s.durationMinutes)}
                  </span>
                </span>
                <span className="shrink-0 text-right text-[15px] font-semibold tabular">
                  {s.priceType === "from" && <span className="block text-[11px] font-normal text-muted-foreground">desde</span>}
                  {formatPYG(s.price)}
                </span>
              </button>
            );
          })}
        </div>
      </StepCard>

      {/* 2. Día y horario */}
      <StepCard
        id="paso-2"
        n={2}
        title="Elegí el día y el horario"
        state={stateOf(2)}
        summary={
          selectedDay &&
          time && (
            <>
              {longDay(selectedDay)} · <span className="font-mono tabular">{time}</span>
            </>
          )
        }
        onEdit={() => goTo("pick", "paso-2")}
      >
        {service && (
          <div className="flex flex-col gap-4">
            <WeekPicker
              week={week}
              maxWeek={maxWeek}
              days={days}
              today={today}
              lastAllowed={lastAllowed}
              slotsByDay={slotsByDay}
              selectedDay={selectedDay}
              loading={loading && !weekLoaded}
              onWeek={(w) => {
                setChosenWeek(w);
                setDay(null);
                setTime(null);
              }}
              onDay={(d) => {
                setDay(d);
                setTime(null);
              }}
            />
            {noSlotsThisWeek && (
              <p className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-inset px-3 py-2.5 text-sm text-muted-foreground">
                {week < maxWeek ? "No hay horarios libres esta semana." : `No quedan horarios libres en los próximos ${maxDays} días.`}
                {week < maxWeek && (
                  <button
                    type="button"
                    onClick={() => {
                      setChosenWeek(week + 1);
                      setDay(null);
                      setTime(null);
                    }}
                    className="flex items-center gap-1 font-semibold text-primary hover:underline"
                  >
                    Ver la siguiente <ChevronRight className="size-4" />
                  </button>
                )}
              </p>
            )}

            <div id="paso-horario" className="flex scroll-mt-4 flex-col gap-3 border-t pt-4">
              {slotError && (
                <p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2.5 text-sm text-warning">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" /> {slotError}
                </p>
              )}
              {selectedDay ? (
                <>
                  <p className="text-[15px] font-semibold">
                    Horarios libres del {WEEKDAYS_LONG[weekdayOf(selectedDay)].toLowerCase()} {Number(selectedDay.slice(8, 10))}
                  </p>
                  {[
                    ["Mañana", morning],
                    ["Tarde", afternoon],
                  ].map(([label, list]) =>
                    (list as string[]).length ? (
                      <div key={label as string} className="flex flex-col gap-2">
                        <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label as string}</span>
                        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                          {(list as string[]).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => {
                                setTime(s);
                                setSlotError(null);
                              }}
                              aria-pressed={time === s}
                              className={cn(
                                "h-11 rounded-xl border text-[15px] font-medium font-mono tabular transition-colors",
                                time === s
                                  ? "border-primary bg-primary font-semibold text-primary-foreground"
                                  : "border-line-strong bg-card hover:border-primary/60 hover:bg-primary-soft",
                              )}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null,
                  )}
                  {loading && daySlots.length === 0 && <p className="text-sm text-muted-foreground">Buscando horarios libres…</p>}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {loading ? "Buscando horarios libres…" : "Tocá un día con lugares libres para ver los horarios."}
                </p>
              )}
            </div>
          </div>
        )}
        {/* Pantalla grande: el botón de cada paso va al final del paso (en el celular, en la barra de abajo). */}
        {current === 2 && <StepAction>{action}</StepAction>}
      </StepCard>

      {/* 3. Tus datos */}
      <StepCard id="paso-3" n={3} title="Tus datos" state={stateOf(3)}>
        {details && (
          <DetailsForm
            business={business}
            service={service}
            date={selectedDay}
            time={time}
            onPending={setSubmitting}
            onSlotLost={onSlotLost}
            onBooked={(b) => {
              setBooked(b);
              goTo("done");
            }}
          />
        )}
        {details && <StepAction>{action}</StepAction>}
      </StepCard>

      {/* Resumen y acción, fijo abajo (en el celular; en pantalla grande va en "Tu reserva"). */}
      {service && current >= 2 && (
        <BottomBar
          className="lg:hidden"
          title={service.name}
          subtitle={
            ready ? (
              <SummaryLine service={service} date={selectedDay!} time={time!} today={today} />
            ) : (
              `${formatDuration(service.durationMinutes)} · ${service.priceType === "from" ? "desde " : ""}${formatPYG(service.price)}`
            )
          }
        >
          {action}
        </BottomBar>
      )}
    </PublicColumns>
  );
}

/** Pantalla grande: el botón del paso, a lo ancho al final del paso (en el celular va en la barra de abajo). */
function StepAction({ children }: { children: React.ReactNode }) {
  return <div className="mt-5 hidden flex-col lg:flex [&>button]:justify-center">{children}</div>;
}

/** Pantalla grande: resumen de lo elegido hasta ahora, en la columna izquierda (sin botón: va en cada paso). */
function ReservationCard({
  service,
  date,
  time,
  today,
}: {
  service: PublicService | null;
  date: string | null;
  time: string | null;
  today: string;
}) {
  return (
    <section aria-label="Tu reserva" className="flex flex-col gap-4 rounded-2xl bg-card p-6 ring-1 ring-border">
      <h2 className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Tu reserva</h2>
      <dl className="flex flex-col gap-3.5 text-[15px]">
        <div>
          <dt className="text-[13px] text-muted-foreground">Servicio</dt>
          <dd className={service ? "mt-0.5 font-medium" : "mt-0.5 text-faint"}>
            {service ? <ServiceSummary service={service} /> : "Todavía no elegiste"}
          </dd>
        </div>
        <div>
          <dt className="text-[13px] text-muted-foreground">Día y horario</dt>
          <dd className={date && time ? "mt-0.5 font-medium" : "mt-0.5 text-faint"}>
            {date && time ? (
              <>
                {date === today ? "Hoy" : longDay(date)} · <span className="tabular">{time}</span>
              </>
            ) : (
              "Todavía no elegiste"
            )}
          </dd>
        </div>
      </dl>
      {/* El botón ocupa todo el ancho de la tarjeta. */}
    </section>
  );
}

/** "Barba · 30 min · ₲ 40.000" */
function ServiceSummary({ service }: { service: PublicService }) {
  return (
    <>
      {service.name} · {formatDuration(service.durationMinutes)} · {service.priceType === "from" && "desde "}
      <span className="tabular">{formatPYG(service.price)}</span>
    </>
  );
}

// ---------------------------------------------------------------------------
// Paso 3: tus datos
// ---------------------------------------------------------------------------

type Saved = { name: string; phone: string };

function readSaved(): Saved {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const v = raw ? (JSON.parse(raw) as Partial<Saved>) : {};
    return { name: typeof v.name === "string" ? v.name : "", phone: typeof v.phone === "string" ? v.phone : "" };
  } catch {
    return { name: "", phone: "" };
  }
}

/** El formulario y el botón de la barra de abajo se conectan por el id del form. */
const FORM_ID = "booking-form";

function DetailsForm({
  business,
  service,
  date,
  time,
  onPending,
  onSlotLost,
  onBooked,
}: {
  business: BookingBusiness;
  service: PublicService;
  date: string;
  time: string;
  onPending: (pending: boolean) => void;
  onSlotLost: (message: string) => void;
  onBooked: (b: Booked) => void;
}) {
  // Este paso solo se muestra en el navegador (después de elegir), así que se puede leer localStorage acá.
  const [saved] = useState(readSaved);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  useEffect(() => onPending(pending), [pending, onPending]);

  const submit = (form: FormData) => {
    const name = String(form.get("name") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    setError(null);
    startTransition(async () => {
      const result = await bookAppointment({
        slug: business.slug,
        serviceId: service.id,
        date,
        time,
        name,
        phone,
        notes: String(form.get("notes") ?? ""),
        website: String(form.get("website") ?? ""),
      });
      if (!result.ok) {
        if (result.code === "slot") onSlotLost(result.message);
        else setError(result.message);
        return;
      }
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ name, phone }));
      } catch {
        // Sin almacenamiento (modo privado): no pasa nada.
      }
      onBooked({ ...result, name });
    });
  };

  return (
    <form id={FORM_ID} action={submit} className="flex flex-col gap-4" aria-busy={pending}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="bk-name">Nombre y apellido</Label>
        <Input
          id="bk-name"
          name="name"
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          defaultValue={saved.name}
          placeholder="Ej.: María González"
          className="h-11"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="bk-phone">Celular (WhatsApp)</Label>
        <Input
          id="bk-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          required
          autoComplete="tel"
          defaultValue={saved.phone}
          placeholder="0981 123 456"
          className="h-11"
        />
        <p className="text-sm text-muted-foreground">{business.name} te va a escribir a este número si necesita avisarte algo.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="bk-notes">
          Nota <span className="font-normal text-muted-foreground">(opcional)</span>
        </Label>
        <Textarea id="bk-notes" name="notes" maxLength={300} rows={3} placeholder="¿Algo que el negocio deba saber?" />
      </div>
      {/* Campo trampa para bots: invisible para las personas. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="bk-website">No completar</label>
        <input id="bk-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Al confirmar, te vamos a mostrar un link para ver, cambiar o cancelar tu turno cuando quieras.
      </p>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Listo
// ---------------------------------------------------------------------------

function SuccessScreen({
  business,
  booked,
  service,
  date,
  time,
  today,
  onRestart,
}: {
  business: BookingBusiness;
  booked: Booked;
  service: PublicService;
  date: string;
  time: string;
  today: string;
  onRestart: () => void;
}) {
  const confirmed = booked.status === "confirmed";
  const chat = whatsAppLink(
    business.whatsapp,
    `Hola, soy ${booked.name}. Acabo de reservar ${booked.serviceName} para ${relativeDay(date, today)} a las ${time} desde la página de reservas.`,
  );

  const addToCalendar = () => {
    const ics = buildIcs({
      uid: booked.appointmentId,
      date,
      time,
      durationMinutes: booked.durationMinutes,
      timeZone: business.timezone,
      title: `${booked.serviceName} · ${business.name}`,
      location: business.place,
      description: confirmed ? "Turno confirmado." : `Turno por confirmar: ${business.name} te va a avisar.`,
    });
    downloadIcs(`turno-${business.slug}-${date}.ics`, ics);
  };

  return (
    <div className="flex flex-col gap-4" aria-live="polite">
      <section className="flex flex-col items-center gap-3 rounded-2xl bg-card px-5 pt-7 pb-6 text-center ring-1 ring-border">
        <div className="flex size-14 items-center justify-center rounded-full bg-success text-primary-foreground">
          <Check className="size-7" strokeWidth={3} />
        </div>
        <h2 className="text-2xl font-semibold tracking-tight">¡Listo, tu turno está reservado!</h2>
        <p className="max-w-sm text-[15px] text-muted-foreground">
          {confirmed
            ? `Te esperamos en ${business.name}.`
            : `${business.name} te va a confirmar por WhatsApp. ¡Te esperamos!`}
        </p>

        {/* El turno */}
        <div className="mt-2 w-full overflow-hidden rounded-xl border text-left">
          <div className="flex items-center gap-4 p-4">
            <DateBadge date={date} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{booked.serviceName}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{longDay(date)}</p>
              <p className="font-mono text-lg font-semibold tabular">{time}</p>
            </div>
            <span
              className={cn(
                "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
                confirmed ? "bg-success-soft text-success" : "bg-primary-soft text-primary",
              )}
            >
              {confirmed ? "Confirmado" : "Por confirmar"}
            </span>
          </div>
          <div className="flex flex-col gap-1 border-t bg-inset/60 px-4 py-2.5 text-sm text-muted-foreground">
            <p>
              {formatDuration(booked.durationMinutes)} · {service.priceType === "from" && "desde "}
              <span className="tabular">{formatPYG(service.price)}</span>
            </p>
            {business.place && (
              <p className="flex items-center gap-1.5">
                <MapPin className="size-3.5 shrink-0" /> {business.place}
              </p>
            )}
            <DirectionsLink href={business.mapsUrl} className="mt-1 self-start" />
          </div>
        </div>
      </section>

      {booked.manageToken && (
        <section className="flex flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-border sm:p-5">
          <div>
            <h3 className="text-base font-semibold">¿Necesitás cambiar algo?</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Desde tu turno podés confirmar que vas, cambiar el horario o cancelar, sin escribirle a nadie.
            </p>
          </div>
          <Link
            href={`/t/${booked.manageToken}`}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-[color-mix(in_oklch,var(--primary),black_12%)]"
          >
            <CalendarCheck2 className="size-5" /> Ver mi turno
          </Link>
        </section>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={addToCalendar}
          className="flex h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-card font-medium transition-colors hover:bg-inset"
        >
          <CalendarPlus className="size-4" /> Agregar a mi calendario
        </button>
        {chat && (
          <a
            href={chat}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-success/30 bg-success-soft font-medium text-success transition-colors hover:bg-success/20"
          >
            <MessageCircle className="size-4" /> Escribir al negocio
          </a>
        )}
      </div>

      {!booked.manageToken && (
        <p className="text-center text-sm text-muted-foreground">
          ¿Necesitás cambiar o cancelar? {chat ? "Escribile al negocio por WhatsApp." : "Comunicate con el negocio."}
        </p>
      )}

      <button
        type="button"
        onClick={onRestart}
        className="mx-auto rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-inset hover:text-foreground"
      >
        Hacer otra reserva
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Piezas
// ---------------------------------------------------------------------------

function SummaryLine({ service, date, time, today }: { service: PublicService; date: string; time: string; today: string }) {
  return (
    <>
      {date === today ? "Hoy" : `${WEEKDAYS_SHORT[weekdayOf(date)]} ${Number(date.slice(8, 10))}`} ·{" "}
      <span className="font-mono tabular">{time}</span> · {service.priceType === "from" && "desde "}
      {formatPYG(service.price)}
    </>
  );
}
