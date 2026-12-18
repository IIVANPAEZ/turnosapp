"use client";

import { useState } from "react";
import { usePlanFeatures } from "@/components/appointments/message-templates";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TodayPanel } from "@/components/today/today-panel";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import type { TodayAppointment } from "@/lib/appointments/status";
import type { AgendaDay } from "@/lib/agenda/data";
import { finishAppointment, setAppointmentStatus } from "@/lib/agenda/actions";
import { AppointmentDetail } from "./agenda/appointment-detail";
import { HomeNotice, useHomeActions } from "./home-actions";

type HomeTodayProps = {
  day: AgendaDay;
  dateLabel: string;
  timeZone: string;
  today: string;
  businessName: string;
  hours: { hasHours: boolean; open: { start: string; end: string }[]; allDayBlock: string | null };
};

/** Tarjeta "Hoy" del inicio conectada: acciones rápidas y detalle (mismos paneles que la agenda). */
export function HomeToday({ day, dateLabel, timeZone, today, businessName, hours }: HomeTodayProps) {
  const isMobile = useMediaQuery("(max-width: 639px)");
  const [openId, setOpenId] = useState<string | null>(null);
  const { openNew, notify: setNotice } = useHomeActions();

  const all = [...day.appointments, ...day.inactive];
  const opened = openId ? all.find((a) => a.id === openId) ?? null : null;
  const items: TodayAppointment[] = all.map((a) => ({
    id: a.id,
    start: a.start,
    end: a.end,
    clientName: a.clientName,
    serviceName: a.serviceName,
    status: a.status,
    rescheduledTo: a.rescheduledTo,
    price: a.price,
  }));

  const { clientHistory } = usePlanFeatures();
  const sheetClass = cn("gap-0 p-0", isMobile ? "max-h-[94dvh] rounded-t-2xl" : "sm:max-w-md");

  return (
    <>
      <HomeNotice />

      <TodayPanel
        appointments={items}
        dateLabel={dateLabel}
        timeZone={timeZone}
        hours={hours}
        onOpen={setOpenId}
        onCreate={openNew}
        onAction={async (id, status) => {
          const result = await setAppointmentStatus(id, status);
          if (!result.ok) return result.error;
          setNotice(result.message);
          return null;
        }}
        visitNotes={clientHistory}
        onFinish={async (id, method, amount, note) => {
          const result = await finishAppointment(id, method, amount, note);
          if (!result.ok) return result.error;
          setNotice(result.message);
          return null;
        }}
      />

      {/* Detalle del turno */}
      <Sheet open={!!opened} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent side={isMobile ? "bottom" : "center"} className={sheetClass}>
          {opened && (
            <>
              <SheetHeader className="px-5 pt-5 pb-3">
                <SheetTitle className="text-lg">{opened.clientName}</SheetTitle>
                <SheetDescription>Detalle del turno</SheetDescription>
              </SheetHeader>
              <AppointmentDetail
                key={opened.id}
                appointment={opened}
                businessName={businessName}
                timeZone={timeZone}
                today={today}
                view="dia"
                onChanged={(message) => setNotice(message)}
                onAttended={(message) => {
                  setOpenId(null);
                  setNotice(message);
                }}
              />
            </>
          )}
        </SheetContent>
      </Sheet>

    </>
  );
}
