import { describe, expect, it } from "vitest";
import { summarize } from "@/lib/admin/summary";
import {
  accessInfo,
  annualSavings,
  monthsLeft,
  parseBilling,
  paymentInfoLink,
  paymentQuote,
  planPrice,
  upgradePrice,
  type QuoteBusiness,
} from "@/lib/plans";

const DAY = 24 * 60 * 60 * 1000;
// 15 de diciembre de 2026, 12:00 en Paraguay (UTC-3).
const NOW = Date.parse("2026-12-15T15:00:00Z");
const at = (days: number) => new Date(NOW + days * DAY).toISOString();
/** NOW + n meses (+ días), como lo suma Postgres. */
const inMonths = (months: number, days = 0) => {
  const d = new Date(NOW);
  d.setUTCMonth(d.getUTCMonth() + months);
  return new Date(d.getTime() + days * DAY).toISOString();
};

/** Texto del mensaje de WhatsApp. */
const message = (href: string) => decodeURIComponent(new URL(href).searchParams.get("text")!);

describe("precios mensual y anual", () => {
  it("el año cuesta 10 meses", () => {
    expect(planPrice("basico", "mensual")).toBe(79_000);
    expect(planPrice("profesional", "mensual")).toBe(149_000);
    expect(planPrice("basico", "anual")).toBe(790_000);
    expect(planPrice("profesional", "anual")).toBe(1_490_000);
    expect(annualSavings("basico")).toBe(158_000);
    expect(annualSavings("profesional")).toBe(298_000);
  });

  it("lee el período de la URL o la base", () => {
    expect(parseBilling("anual")).toBe("anual");
    expect(parseBilling(["anual"])).toBe("anual");
    expect(parseBilling("mensual")).toBe("mensual");
    expect(parseBilling(null)).toBe("mensual");
    expect(parseBilling("x")).toBe("mensual");
  });
});

describe("pase del Básico al Profesional (igual que private.upgrade_price)", () => {
  it("cuenta el mes empezado como entero", () => {
    expect(monthsLeft(inMonths(6), NOW)).toBe(6);
    expect(monthsLeft(inMonths(6, 1), NOW)).toBe(7);
    expect(monthsLeft(at(1), NOW)).toBe(1);
    expect(monthsLeft(at(-1), NOW)).toBe(1);
  });

  it("suma meses como Postgres al final de mes", () => {
    // 31/01 + 1 mes = 28/02: vence el 01/03 → quedan 2 meses.
    const jan31 = Date.parse("2027-01-31T12:00:00Z");
    expect(monthsLeft("2027-02-28T12:00:00Z", jan31)).toBe(1);
    expect(monthsLeft("2027-03-01T12:00:00Z", jan31)).toBe(2);
  });

  it("mensual: diferencia fija", () => {
    expect(upgradePrice("mensual", inMonths(1), NOW)).toBe(70_000);
  });

  it("anual: proporcional a los meses que quedan, redondeado a mil, máximo 12", () => {
    expect(upgradePrice("anual", inMonths(6), NOW)).toBe(350_000);
    expect(upgradePrice("anual", inMonths(6, 1), NOW)).toBe(408_000);
    expect(upgradePrice("anual", inMonths(11), NOW)).toBe(642_000);
    expect(upgradePrice("anual", inMonths(3), NOW)).toBe(175_000);
    expect(upgradePrice("anual", at(1), NOW)).toBe(58_000);
    expect(upgradePrice("anual", inMonths(12, 5), NOW)).toBe(700_000);
  });
});

describe("cuánto paga cada negocio", () => {
  const trial: QuoteBusiness = { plan: "basico", access: accessInfo(at(5), null, NOW), billing: null };
  const basicMonthly: QuoteBusiness = {
    plan: "basico",
    access: accessInfo(at(20), at(-10), NOW),
    billing: "mensual",
  };
  const basicAnnual: QuoteBusiness = { plan: "basico", access: accessInfo(inMonths(6), at(-180), NOW), billing: "anual" };
  const proAnnual: QuoteBusiness = { plan: "profesional", access: accessInfo(inMonths(4), at(-240), NOW), billing: "anual" };
  const expired: QuoteBusiness = { plan: "basico", access: accessInfo(at(-2), at(-32), NOW), billing: "mensual" };

  it("en prueba o vencido: el período completo que eligió", () => {
    expect(paymentQuote("basico", "mensual", trial, NOW)).toEqual({ kind: "mes", amount: 79_000, billing: "mensual" });
    expect(paymentQuote("profesional", "anual", trial, NOW)).toEqual({
      kind: "anual",
      amount: 1_490_000,
      billing: "anual",
    });
    expect(paymentQuote("basico", "anual", expired, NOW)).toEqual({ kind: "anual", amount: 790_000, billing: "anual" });
  });

  it("renovación del mismo plan: el período que elige ahora", () => {
    expect(paymentQuote("basico", "anual", basicMonthly, NOW).kind).toBe("anual");
  });

  it("Básico → Profesional: la diferencia según cómo pagó el Básico", () => {
    expect(paymentQuote("profesional", "mensual", basicMonthly, NOW)).toEqual({
      kind: "diferencia",
      amount: 70_000,
      billing: "mensual",
    });
    expect(paymentQuote("profesional", "mensual", basicAnnual, NOW)).toEqual({
      kind: "diferencia",
      amount: 350_000,
      billing: "anual",
      months: 6,
    });
  });

  it("Profesional → Básico: al vencer, en el período que elige", () => {
    expect(paymentQuote("basico", "anual", proAnnual, NOW)).toEqual({
      kind: "al-vencer",
      amount: 790_000,
      billing: "anual",
    });
  });

  it("mensaje de WhatsApp con el período", () => {
    const name = "Barbería El Centro";
    expect(message(paymentInfoLink("profesional", name, paymentQuote("profesional", "mensual", trial, NOW)))).toBe(
      'Hola, elegí el plan Profesional de TurnoPy (Gs. 149.000 por mes) para mi negocio "Barbería El Centro". ¿Me pasan los datos para el pago?',
    );
    expect(message(paymentInfoLink("profesional", name, paymentQuote("profesional", "anual", trial, NOW)))).toBe(
      'Hola, elegí el plan Profesional de TurnoPy con pago anual (Gs. 1.490.000 por año) para mi negocio "Barbería El Centro". ¿Me pasan los datos para el pago?',
    );
    expect(
      message(paymentInfoLink("profesional", name, paymentQuote("profesional", "mensual", basicAnnual, NOW))),
    ).toBe(
      'Hola, quiero pasarme al plan Profesional pagando la diferencia por los 6 meses que me quedan (Gs. 350.000) para mi negocio "Barbería El Centro". ¿Me pasan los datos para el pago?',
    );
    expect(message(paymentInfoLink("basico", name, paymentQuote("basico", "anual", proAnnual, NOW)))).toBe(
      'Hola, quiero pasarme al plan Básico con pago anual (Gs. 790.000 por año) cuando venza mi plan actual para mi negocio "Barbería El Centro". ¿Me pasan los datos para el pago?',
    );
  });
});

describe("resumen: lo que suman por mes", () => {
  it("el anual cuenta su año ÷ 12", () => {
    const s = summarize(
      [
        { plan: "basico", access_until: at(20), last_paid_at: at(-10), created_at: at(-40), billing: "mensual" },
        { plan: "profesional", access_until: at(200), last_paid_at: at(-10), created_at: at(-40), billing: "anual" },
      ],
      [],
      NOW,
    );
    expect(s.monthlyRevenue).toBe(79_000 + Math.round(1_490_000 / 12));
  });
});
