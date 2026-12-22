import { describe, expect, it } from "vitest";
import { monthKey, monthLabel, summarize } from "@/lib/admin/summary";

const DAY = 24 * 60 * 60 * 1000;
// 15 de diciembre de 2026, 12:00 en Paraguay (UTC-3).
const NOW = Date.parse("2026-12-15T15:00:00Z");
const at = (days: number) => new Date(NOW + days * DAY).toISOString();

describe("resumen de administración", () => {
  it("mes en la hora de Paraguay", () => {
    // 1 de diciembre 01:00 UTC = 30 de noviembre 22:00 en Paraguay.
    expect(monthKey("2026-12-01T01:00:00Z")).toBe("2026-11");
    expect(monthKey("2026-12-01T04:00:00Z")).toBe("2026-12");
    expect(monthLabel("2026-01")).toBe("enero 2026");
  });

  it("cuenta negocios por estado y suma lo que pagan por mes", () => {
    const s = summarize(
      [
        { plan: "basico", access_until: at(20), last_paid_at: at(-10), created_at: at(-40) }, // paga Básico
        { plan: "profesional", access_until: at(5), last_paid_at: at(-25), created_at: at(-60) }, // paga Profesional
        { plan: "empresa", access_until: at(10), last_paid_at: at(-20), created_at: at(-90) }, // paga Empresa (sin precio fijo)
        { plan: "basico", access_until: at(10), last_paid_at: null, created_at: at(-4) }, // prueba
        { plan: "basico", access_until: at(2), last_paid_at: null, created_at: at(-12) }, // prueba por terminar
        { plan: "basico", access_until: at(-1), last_paid_at: null, created_at: at(-15) }, // prueba vencida
        { plan: "profesional", access_until: at(-3), last_paid_at: at(-33), created_at: at(-70) }, // plan vencido
        { plan: "profesional", access_until: null, last_paid_at: null, created_at: at(-1) }, // sin vencimiento
      ],
      [],
      NOW,
    );
    expect(s).toMatchObject({
      paying: 3,
      monthlyRevenue: 79_000 + 149_000,
      trial: 2,
      trialEndingSoon: 1,
      expired: 2,
      newThisWeek: 2,
    });
  });

  it("lo cobrado por mes, sin los pagos deshechos", () => {
    const s = summarize(
      [],
      [
        { amount: 159_000, created_at: "2026-12-10T15:00:00Z", undone_at: null },
        { amount: 70_000, created_at: "2026-12-12T15:00:00Z", undone_at: null },
        { amount: 89_000, created_at: "2026-12-13T15:00:00Z", undone_at: "2026-12-13T16:00:00Z" }, // deshecho
        { amount: 89_000, created_at: "2026-11-20T15:00:00Z", undone_at: null },
        { amount: null, created_at: "2026-11-21T15:00:00Z", undone_at: null }, // Empresa
        { amount: 89_000, created_at: "2025-01-05T15:00:00Z", undone_at: null }, // fuera de los 6 meses
      ],
      NOW,
    );
    expect(s.months.map((m) => m.key)).toEqual(["2026-12", "2026-11", "2026-10", "2026-09", "2026-08", "2026-07"]);
    expect(s.months[0]).toMatchObject({ label: "diciembre 2026", total: 229_000, count: 2 });
    expect(s.months[1]).toMatchObject({ total: 89_000, count: 2 });
    expect(s.months[2]).toMatchObject({ total: 0, count: 0 });
  });
});
