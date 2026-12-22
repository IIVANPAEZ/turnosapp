"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarCheck2,
  CalendarPlus,
  Check,
  ChevronRight,
  Clock,
  Loader2,
  MessageCircle,
} from "lucide-react";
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
import {
  BarButton,
  BottomBar,
  PublicColumns,
  SlotGrid,
  StepContext,
  StepPanel,
  Stepper,
  WeekPicker,
  dayTitle,
  type StepState,
} from "@/components/public/booking-parts";
import { PlaceCard } from "@/components/public/place-card";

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
  /** Datos del negocio: columna izquierda en pantalla grande; en el celular, debajo de la reserva. */
  aside: React.ReactNode;
  /** Mapa del local (sale del link de Maps del negocio; null si no lo cargó). Se muestra al confirmar. */
  map: React.ReactNode;
};

type Stage = "pick" | "details" | "done";
type Booked = Extract<BookingResult, { ok: true }> & { name: string };

/** Nombre y celular se recuerdan en este navegador para la próxima reserva. */
const STORAGE_KEY = "turnosapp:cliente";

const longDay = (d: string) =>
  `${WEEKDAYS_LONG[weekdayOf(d)]} ${Number(d.slice(8, 10))} de ${MONTHS_LONG[Number(d.slice(5, 7)) - 1]}`;

export function BookingFlow({ business, services, today, maxDays, aside, map }: BookingFlowProps) {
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
    scrollTo("reserva");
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
      <SuccessScreen
        business={business}
        booked={booked}
        service={service}
        date={selectedDay}
        time={time}
        today={today}
        map={map}
        onRestart={restart}
      />
    );
  }

  // Un paso a la vez: 1 servicio · 2 día y horario · 3 tus datos.
  const details = stage === "details" && !!service && !!selectedDay && !!time;
  const current = details ? 3 : service && !editingService ? 2 : 1;
  const stateOf = (n: number): StepState => (n === current ? "active" : n < current ? "done" : "todo");

  const editService =
    services.length > 1
      ? () => {
          setEditingService(true);
          setStage("pick");
          scrollTo("reserva");
        }
      : undefined;
  const editSlot = () => goTo("pick", "reserva");

  // La acción principal: en la barra de abajo (celular) o al final del paso (pantalla grande); solo se ve una.
  const action = details ? (
    // key distinta: si fuera el mismo <button>, el toque en "Continuar" lo convertiría en submit
    // a mitad del click y el navegador enviaría el formulario (¡reservando sin confirmar!).
    <BarButton key="submit" type="submit" form={FORM_ID} disabled={submitting}>
      {submitting && <Loader2 className="size-4 animate-spin" />}
      {submitting ? "Reservando…" : "Confirmar reserva"}
    </BarButton>
  ) : (
    <BarButton key="continue" type="button" disabled={!ready} onClick={() => goTo("details", "reserva")}>
      {ready ? "Continuar" : !service || current === 1 ? "Elegí un servicio" : selectedDay ? "Elegí un horario" : "Elegí un día"}
    </BarButton>
  );

  return (
    <PublicColumns
      aside={
        <>
          {/* Arriba de todo, a la vista mientras se elige; aparece recién cuando hay algo elegido (vacía no aporta). */}
          {service && current >= 2 && (
            <ReservationCard service={service} date={ready ? selectedDay : null} time={ready ? time : null} today={today} />
          )}
          {aside}
        </>
      }
    >
      <div id="reserva" className="flex scroll-mt-4 flex-col gap-4">
        <Stepper
          className="px-1"
          steps={[
            { label: "Servicio", state: stateOf(1), onSelect: stateOf(1) === "done" ? editService : undefined },
            { label: "Día y horario", state: stateOf(2), onSelect: stateOf(2) === "done" ? editSlot : undefined },
            { label: "Tus datos", state: stateOf(3) },
          ]}
        />

        {current === 1 && (
          <StepPanel step={1} total={3} title="¿Qué te vas a hacer?">
            <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Servicio">
              {services.map((s) => (
                <ServiceOption key={s.id} service={s} selected={s.id === serviceId} onSelect={() => pickService(s.id)} />
              ))}
            </div>
          </StepPanel>
        )}

        {current === 2 && service && (
          <StepPanel
            step={2}
            total={3}
            title="Elegí el día y el horario"
            context={
              <StepContext onEdit={editService}>
                <ServiceSummary service={service} />
              </StepContext>
            }
            footer={<StepAction>{action}</StepAction>}
          >
            <div className="flex flex-col gap-5">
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
                <p className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-inset px-4 py-3 text-sm text-muted-foreground">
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

              <div id="paso-horario" className="flex scroll-mt-4 flex-col gap-4 border-t pt-5">
                {slotError && (
                  <p role="alert" className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning-soft px-3 py-2.5 text-sm text-warning">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" /> {slotError}
                  </p>
                )}
                {selectedDay ? (
                  <>
                    <p className="text-[15px] font-semibold">{dayTitle(selectedDay, today)}</p>
                    <SlotGrid
                      slots={daySlots}
                      selected={time}
                      onSelect={(slot) => {
                        setTime(slot);
                        setSlotError(null);
                      }}
                    />
                    {loading && daySlots.length === 0 && <p className="text-sm text-muted-foreground">Buscando horarios libres…</p>}
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {loading ? "Buscando horarios libres…" : "Tocá un día con lugares libres para ver los horarios."}
                  </p>
                )}
              </div>
            </div>
          </StepPanel>
        )}

        {current === 3 && service && selectedDay && time && (
          <StepPanel
            step={3}
            total={3}
            title="Tus datos"
            context={
              <StepContext onEdit={editSlot}>
                <span className="font-medium text-foreground">{service.name}</span> ·{" "}
                {selectedDay === today ? "Hoy" : longDay(selectedDay)} · <span className="tabular">{time}</span>
              </StepContext>
            }
            footer={<StepAction>{action}</StepAction>}
          >
            <DetailsForm
              business={business}
              service={service}
              date={selectedDay}
              time={time}
              onPending={setSubmitting}
              onSlotLost={onSlotLost}
              onBooked={(b) => {
                setBooked(b);
                setStage("done");
                setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 50);
              }}
            />
          </StepPanel>
        )}

        {/* Celular: los datos del negocio van debajo de la reserva (lo primero que se ve es el paso). */}
        <div className="flex flex-col gap-4 pt-2 lg:hidden">{aside}</div>
      </div>

      {/* Resumen y acción, fijo abajo (en el celular; en pantalla grande va al final del paso). */}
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

/** Un servicio para elegir: nombre en primer plano, duración debajo y el precio a la derecha. */
function ServiceOption({ service: s, selected, onSelect }: { service: PublicService; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "group flex w-full items-center gap-4 rounded-xl border px-4 py-4 text-left transition-colors sm:px-5",
        selected ? "border-primary bg-primary-soft/50 ring-1 ring-primary" : "border-border bg-card hover:border-primary/50 hover:bg-primary-soft/40",
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-base leading-snug font-semibold text-foreground">{s.name}</span>
        {s.description && <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">{s.description}</span>}
        <span className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock className="size-3.5" aria-hidden="true" /> {formatDuration(s.durationMinutes)}
        </span>
      </span>
      <span className="shrink-0 text-right">
        {s.priceType === "from" && <span className="block text-xs text-muted-foreground">desde</span>}
        <span className="text-base font-semibold tabular">{formatPYG(s.price)}</span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
          selected ? "border-primary bg-primary text-primary-foreground" : "border-line-strong group-hover:border-primary/60",
        )}
      >
        {selected && <Check className="size-3" strokeWidth={3.5} />}
      </span>
    </button>
  );
}

/** Pantalla grande: el botón del paso, a lo ancho al final del paso (en el celular va en la barra de abajo). */
function StepAction({ children }: { children: React.ReactNode }) {
  return <div className="mt-6 hidden flex-col lg:flex [&>button]:justify-center">{children}</div>;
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
    <section
      aria-label="Tu reserva"
      className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-[var(--card-shadow)] ring-1 ring-border sm:p-6"
    >
      <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Tu reserva</h2>
      <dl className="flex flex-col gap-3 text-[15px]">
        <div className="flex items-start gap-3">
          <dt className="sr-only">Servicio</dt>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-inset text-muted-foreground">
            <Clock className="size-4" aria-hidden="true" />
          </span>
          <dd className={service ? "font-medium" : "text-faint"}>
            {service ? (
              <>
                {service.name}
                <span className="block text-sm font-normal text-muted-foreground">
                  {formatDuration(service.durationMinutes)} · {service.priceType === "from" && "desde "}
                  <span className="tabular">{formatPYG(service.price)}</span>
                </span>
              </>
            ) : (
              "Todavía no elegiste"
            )}
          </dd>
        </div>
        <div className="flex items-start gap-3">
          <dt className="sr-only">Día y horario</dt>
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg",
              date && time ? "bg-primary-soft text-primary" : "bg-inset text-muted-foreground",
            )}
          >
            <CalendarCheck2 className="size-4" aria-hidden="true" />
          </span>
          <dd className={date && time ? "pt-1.5 font-medium" : "pt-1.5 text-faint"}>
            {date && time ? (
              <>
                {date === today ? "Hoy" : longDay(date)} · <span className="tabular">{time}</span>
              </>
            ) : (
              "Elegí el día y el horario"
            )}
          </dd>
        </div>
      </dl>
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

/** "14:30" + 30 min → "15:00" */
function endTime(time: string, minutes: number) {
  const total = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) + minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * La reserva quedó guardada (solo se llega con la respuesta ok de bookAppointment).
 * Izquierda: confirmación, el resumen del turno y qué hacer después. Derecha: dónde queda, con el mapa del local
 * (el del link de Maps que cargó el negocio; sin link, solo la dirección; sin dirección ni link, no hay tarjeta).
 */
function SuccessScreen({
  business,
  booked,
  service,
  date,
  time,
  today,
  map,
  onRestart,
}: {
  business: BookingBusiness;
  booked: Booked;
  service: PublicService;
  date: string;
  time: string;
  today: string;
  map: React.ReactNode;
  onRestart: () => void;
}) {
  const confirmed = booked.status === "confirmed";
  const chat = whatsAppLink(
    business.whatsapp,
    `Hola, soy ${booked.name}. Acabo de reservar ${booked.serviceName} para ${relativeDay(date, today)} a las ${time} desde la página de reservas.`,
  );
  const hasPlace = !!business.place || !!business.mapsUrl;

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

  const facts: { label: string; value: React.ReactNode; wide?: boolean }[] = [
    { label: "Servicio", value: booked.serviceName, wide: true },
    { label: "Fecha", value: date === today ? `Hoy, ${longDay(date).toLowerCase()}` : longDay(date), wide: true },
    {
      label: "Horario",
      value: (
        <span className="tabular">
          {time} a {endTime(time, booked.durationMinutes)}
        </span>
      ),
    },
    { label: "Duración", value: formatDuration(booked.durationMinutes) },
    {
      label: "Precio",
      value: (
        <>
          {service.priceType === "from" && <span className="font-normal text-muted-foreground">desde </span>}
          <span className="tabular">{formatPYG(service.price)}</span>
        </>
      ),
    },
    { label: "Dónde", value: business.name },
  ];

  return (
    <div
      id="reserva-lista"
      aria-live="polite"
      className={cn(
        "mx-auto grid w-full animate-in gap-4 px-4 pt-5 duration-500 fade-in slide-in-from-bottom-2 lg:gap-6 lg:px-8 lg:pt-10",
        hasPlace ? "max-w-2xl lg:max-w-6xl lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start" : "max-w-2xl",
      )}
    >
      <section className="overflow-hidden rounded-2xl bg-card shadow-[var(--card-shadow)] ring-1 ring-border">
        {/* Confirmación */}
        <div className="flex flex-col items-center gap-3 px-5 pt-8 pb-6 text-center sm:px-8">
          <span className="flex size-16 items-center justify-center rounded-full bg-success-soft">
            <span className="flex size-11 items-center justify-center rounded-full bg-success text-primary-foreground">
              <Check className="size-6" strokeWidth={3} />
            </span>
          </span>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">¡Listo, tu turno está reservado!</h2>
          <p className="max-w-md text-[15px] text-muted-foreground">
            {confirmed
              ? `Gracias, ${booked.name.split(" ")[0]}. Te esperamos en ${business.name}.`
              : `Gracias, ${booked.name.split(" ")[0]}. ${business.name} te va a confirmar por WhatsApp.`}
          </p>
          <span
            className={cn(
              "rounded-full px-3 py-1 text-xs font-semibold",
              confirmed ? "bg-success-soft text-success" : "bg-primary-soft text-primary",
            )}
          >
            {confirmed ? "Confirmado" : "Por confirmar"}
          </span>
        </div>

        {/* Resumen */}
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t bg-inset/40 px-5 py-5 sm:grid-cols-3 sm:px-8">
          {facts.map((f) => (
            <div key={f.label} className={cn("min-w-0", f.wide && "col-span-2 sm:col-span-1")}>
              <dt className="text-xs font-medium text-muted-foreground">{f.label}</dt>
              <dd className="mt-0.5 text-[15px] font-semibold text-foreground">{f.value}</dd>
            </div>
          ))}
        </dl>

        {/* Qué hacer después */}
        <div className="flex flex-col gap-3 border-t px-5 py-5 sm:px-8 sm:py-6">
          {booked.manageToken ? (
            <>
              <Link
                href={`/t/${booked.manageToken}`}
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-[color-mix(in_oklch,var(--primary),black_12%)]"
              >
                <CalendarCheck2 className="size-5" /> Ver mi turno
              </Link>
              <p className="text-center text-sm text-muted-foreground">
                Desde ahí confirmás que vas, cambiás el horario o cancelás, sin escribirle a nadie.
              </p>
            </>
          ) : (
            <p className="text-center text-sm text-muted-foreground">
              ¿Necesitás cambiar o cancelar? {chat ? "Escribile al negocio por WhatsApp." : "Comunicate con el negocio."}
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={addToCalendar}
              className="flex h-11 items-center justify-center gap-2 rounded-xl border bg-card text-sm font-medium transition-colors hover:border-line-strong hover:bg-inset"
            >
              <CalendarPlus className="size-4" /> Agregar a mi calendario
            </button>
            {chat && (
              <a
                href={chat}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-success/30 bg-success-soft text-sm font-medium text-success transition-colors hover:bg-success/20"
              >
                <MessageCircle className="size-4" /> Escribir por WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>

      <PlaceCard name={business.name} place={business.place} mapsUrl={business.mapsUrl} map={map} className="lg:sticky lg:top-6" />

      <button
        type="button"
        onClick={onRestart}
        className="mx-auto rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-card hover:text-foreground lg:col-span-full"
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
      <span className="tabular">{time}</span> · {service.priceType === "from" && "desde "}
      {formatPYG(service.price)}
    </>
  );
}
