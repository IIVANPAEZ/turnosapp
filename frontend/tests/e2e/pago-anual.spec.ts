import { expect, test, type Page } from "@playwright/test";
import { createBusiness, must, sql, useSession, type Business } from "./support";

/**
 * Pago anual (2 meses gratis): selector Mensual / Anual en la landing y en "Elegí tu plan", Pagá tu plan con el año,
 * TurnoPy confirma el año en /admin y el pase del Básico anual al Profesional cobra los meses que quedan.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

async function readBusiness(b: Business) {
  return must(
    await b.owner.client
      .from("businesses")
      .select("plan, access_until, billing, requested_plan, requested_billing")
      .eq("id", b.businessId)
      .single(),
    "negocio",
  );
}

/** Texto del mensaje de WhatsApp de "Pagá tu plan". */
async function whatsAppText(page: Page) {
  const href = await page.locator("a", { hasText: "Pedir los datos de pago por WhatsApp" }).getAttribute("href");
  return decodeURIComponent(href!);
}

test.describe("pago anual", () => {
  test("landing: arranca en Mensual y con Anual muestra el año, el ahorro y lo lleva al registro", async ({ page }) => {
    await page.goto("/#precios");
    const pricing = page.locator("#precios");
    const pro = pricing.locator("div.rounded-2xl", { has: page.getByRole("heading", { name: "Profesional" }) });

    await expect(pricing.getByRole("button", { name: "Mensual" })).toHaveAttribute("aria-pressed", "true");
    await expect(pro).toContainText("Gs. 149.000por mes");
    await expect(pro).toContainText("o Gs. 1.490.000 por año,con 2 meses gratis");
    await expect(pro.locator("a", { hasText: "Elegir Profesional" })).toHaveAttribute("href", "/registro?plan=profesional");

    await pricing.getByRole("button", { name: /Anual/ }).click();
    await expect(pro).toContainText("Gs. 1.490.000por año");
    await expect(pro).toContainText("Sale Gs. 124.167 por mesAhorrás Gs. 298.000");
    await expect(pro.locator("a", { hasText: "Elegir Profesional" })).toHaveAttribute(
      "href",
      "/registro?plan=profesional&pago=anual",
    );
    // Empresa sigue a consultar.
    await expect(pricing.locator("a", { hasText: "Escribinos" })).toHaveAttribute("href", /wa\.me/);

    await page.goto("/registro?plan=profesional&pago=anual");
    await expect(page.getByText("Elegiste el plan Profesional con pago anual.")).toBeVisible();
  });

  test("Elegí tu plan anual → Pagá tu plan → TurnoPy confirma el año", async ({ page, context, baseURL }) => {
    const b = await createBusiness("anual", "basico", "trial");
    await useSession(context, b.owner, baseURL!);

    await page.goto("/plan?bienvenida=1&plan=profesional&pago=anual");
    await expect(page.getByRole("link", { name: /Anual/ })).toHaveAttribute("aria-current", "true");
    await expect(page.getByText("Ahorrás Gs. 298.000")).toBeVisible();
    // Se puede volver a Mensual sin perder lo demás.
    await page.getByRole("link", { name: "Mensual" }).click();
    await page.waitForURL("**/plan?bienvenida=1&plan=profesional&pago=mensual");
    await expect(page.getByText(/o Gs\. 1\.490\.000 por año,/)).toBeVisible();
    await page.getByRole("link", { name: /Anual/ }).click();
    await page.waitForURL("**/plan?bienvenida=1&plan=profesional&pago=anual");
    await page.getByRole("button", { name: "Elegir Profesional" }).click();

    await page.waitForURL("**/plan/pago");
    await expect(page.getByRole("heading", { name: "Pagá tu plan Profesional anual" })).toBeVisible();
    await expect(
      page.getByText("Gs. 1.490.000 por año, por transferencia bancaria: 12 meses de TurnoPy y ahorrás Gs. 298.000."),
    ).toBeVisible();
    expect(await whatsAppText(page)).toContain(
      'elegí el plan Profesional de TurnoPy con pago anual (Gs. 1.490.000 por año) para mi negocio "Barbería El Centro"',
    );
    expect(await readBusiness(b)).toMatchObject({ requested_plan: "profesional", requested_billing: "anual" });

    // En "Elegí tu plan" figura pendiente y el selector queda en Anual.
    await page.goto("/plan");
    await expect(page.getByText("con pago anual y estamos esperando tu pago.")).toBeVisible();
    await expect(page.getByRole("link", { name: /Anual/ })).toHaveAttribute("aria-current", "true");

    // TurnoPy confirma el año.
    const admin = await createBusiness("anual-admin");
    sql(`insert into private.platform_admins (user_id) values ('${admin.owner.userId}')`);
    const before = await readBusiness(b);
    await useSession(context, admin.owner, baseURL!);
    await page.goto("/admin");
    await page.getByRole("searchbox", { name: "Buscar negocio" }).fill(b.slug);
    const card = page.getByRole("listitem", { name: "Pago pendiente de Barbería El Centro" });
    await expect(card).toContainText("Plan Profesional, pago anual");
    await expect(card).toContainText("Gs. 1.490.000 por año");
    await expect(card.getByRole("button", { name: "Pagó solo 1 mes · Gs. 149.000" })).toBeVisible();
    await card.getByRole("button", { name: "Confirmar año · Gs. 1.490.000" }).click();
    await card.getByRole("button", { name: "¿Seguro? Tocá de nuevo" }).click();
    await expect(card).toHaveCount(0);

    const after = await readBusiness(b);
    expect(after).toMatchObject({ plan: "profesional", billing: "anual", requested_plan: null, requested_billing: null });
    // 12 meses más sobre lo que le quedaba de prueba.
    const added = new Date(after.access_until!).getTime() - new Date(before.access_until!).getTime();
    expect(added).toBeGreaterThan(364 * DAY_MS);
    expect(added).toBeLessThan(367 * DAY_MS);
    await page.getByRole("tab", { name: "Pagos" }).click();
    await expect(
      page
        .getByRole("listitem", { name: "Pago de Barbería El Centro", exact: true })
        .filter({ hasText: "Año completo" })
        .first(),
    ).toContainText("Gs. 1.490.000");
  });

  test("Básico anual → Profesional: paga la diferencia de los meses que le quedan", async ({ page, context, baseURL }) => {
    const b = await createBusiness("anual-sube", "basico", "trial");
    sql(
      `update public.businesses set last_paid_at = now() - interval '6 months', access_until = now() + interval '6 months', billing = 'anual' where id = '${b.businessId}'`,
    );
    await useSession(context, b.owner, baseURL!);

    await page.goto("/plan");
    await expect(page.getByText("Pagás solo la diferencia por los 6 meses que te quedan: Gs. 350.000.")).toBeVisible();
    await page.getByRole("button", { name: "Elegir Profesional" }).click();
    await page.waitForURL("**/plan/pago");
    await expect(page.getByRole("heading", { name: "Pasate al Profesional" })).toBeVisible();
    await expect(page.getByText("Transferí Gs. 350.000 y mandanos el comprobante")).toBeVisible();
    expect(await whatsAppText(page)).toContain("pagando la diferencia por los 6 meses que me quedan (Gs. 350.000)");
  });
});
