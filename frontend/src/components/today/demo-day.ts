import type { TodayAppointment } from "@/lib/appointments/status";

/** Día de ejemplo para las muestras de la tarjeta "Hoy" (inicio y login), con la hora fija en 14:50. */
export const DEMO_APPOINTMENTS: TodayAppointment[] = [
  { id: "1", start: "09:00", end: "09:45", clientName: "Laura Giménez", serviceName: "Corte de cabello", status: "completed" },
  { id: "2", start: "10:00", end: "10:30", clientName: "Martín Ruiz", serviceName: "Barba", status: "cancelled" },
  {
    id: "3",
    start: "11:00",
    end: "12:00",
    clientName: "Marta López",
    serviceName: "Coloración",
    status: "pending",
    rescheduledTo: "jue 14:00",
  },
  { id: "4", start: "14:30", end: "15:30", clientName: "Diego Benítez", serviceName: "Corte + barba", status: "confirmed" },
  { id: "5", start: "15:45", end: "16:30", clientName: "Daniela Ríos", serviceName: "Manicura", status: "confirmed" },
  { id: "6", start: "17:00", end: "17:30", clientName: "Carlos Duarte", serviceName: "Barba", status: "pending" },
];

export const DEMO_NOW = 14 * 60 + 50;

export const DEMO_HOURS = {
  hasHours: true,
  open: [
    { start: "08:00", end: "12:00" },
    { start: "14:00", end: "19:00" },
  ],
};
