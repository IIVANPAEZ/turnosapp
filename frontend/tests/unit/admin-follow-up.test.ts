import { describe, expect, it } from "vitest";
import { followUp, followUpMessage, timeAgo } from "@/lib/admin/follow-up";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse("2026-12-15T15:00:00Z");
const at = (days: number) => new Date(NOW + days * DAY).toISOString();
const base = { requested_plan: null, access_until: at(10), last_paid_at: null, created_at: at(-4), appointments_total: 5 };

describe("seguimiento de administración", () => {
  it("elige un solo grupo por negocio, en orden", () => {
    expect(followUp({ ...base, requested_plan: "basico", access_until: at(-1) }, NOW)).toBe("pendiente");
    expect(followUp({ ...base, access_until: at(-1) }, NOW)).toBe("vencido");
    expect(followUp({ ...base, access_until: at(2) }, NOW)).toBe("prueba-por-terminar");
    expect(followUp({ ...base, access_until: at(4), last_paid_at: at(-26) }, NOW)).toBe("plan-por-vencer");
    expect(followUp({ ...base, access_until: at(20), last_paid_at: at(-10) }, NOW)).toBeNull();
    expect(followUp({ ...base, appointments_total: 0 }, NOW)).toBe("sin-usar");
    expect(followUp({ ...base, appointments_total: 0, created_at: at(-1) }, NOW)).toBeNull(); // recién creado
    expect(followUp({ ...base, access_until: null }, NOW)).toBeNull(); // sin vencimiento
  });

  it("mensajes de WhatsApp con el nombre de pila y sin datos bancarios", () => {
    const c = {
      ownerName: "  Juan Pérez ",
      businessName: "Barbería Don Juan",
      planLabel: "Básico",
      requestedLabel: "Profesional",
      until: "18/12",
      isTrial: true,
    };
    expect(followUpMessage("prueba-por-terminar", c)).toBe(
      'Hola Juan, te escribo de TurnoPy. Tu prueba gratis de "Barbería Don Juan" termina el 18/12. ¿Te ayudo a elegir un plan para seguir sin cortes?',
    );
    expect(followUpMessage("pendiente", c)).toContain("elegiste el plan Profesional");
    expect(followUpMessage("vencido", c)).toContain("Tu prueba gratis");
    expect(followUpMessage("vencido", { ...c, isTrial: false })).toContain("venció el 18/12");
    expect(followUpMessage("plan-por-vencer", c)).toContain("Tu plan Básico");
    expect(followUpMessage(null, { ...c, ownerName: null })).toBe(
      'Hola, te escribo de TurnoPy por "Barbería Don Juan".',
    );
  });

  it("hace cuánto", () => {
    expect(timeAgo(null, NOW)).toBe("nunca");
    expect(timeAgo(at(-0.5), NOW)).toBe("hoy");
    expect(timeAgo(at(-1.2), NOW)).toBe("ayer");
    expect(timeAgo(at(-5), NOW)).toBe("hace 5 días");
    expect(timeAgo(at(-95), NOW)).toBe("hace 3 meses");
  });
});
