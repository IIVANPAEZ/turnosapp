import { expect, test, type Page } from "@playwright/test";
import { addDays, createBusiness, must, sql, todayPY, useSession, type Business } from "./support";

/**
 * Administración (/admin): confirmar pagos, registrar un mes y extender la prueba.
 * Solo para private.platform_admins; los usuarios de prueba se borran al final (y su fila con ellos).
 */

const DAY_MS = 24 * 60 * 60 * 1000;

async function readBusiness(b: Business) {
  return must(
    await b.owner.client
      .from("businesses")
      .select("plan, access_until, last_paid_at, requested_plan")
      .eq("id", b.businessId)
      .single(),
    "negocio",
  );
}

/** Negocio que ya pagó el plan dado, vigente por 20 días más. */
async function paidBusiness(who: string, plan: "basico" | "profesional") {
  const b = await createBusiness(who, plan, "trial");
  sql(
    `update public.businesses set last_paid_at = now() - interval '10 days', access_until = now() + interval '20 days' where id = '${b.businessId}'`,
  );
  return b;
}

/** Busca un negocio por su dirección (todos los de prueba se llaman igual). */
async function search(page: Page, slug: string) {
  await page.getByRole("searchbox", { name: "Buscar negocio" }).fill(slug);
}

/** Botón que pide un segundo toque. */
async function confirmTwice(page: Page, scope: ReturnType<Page["getByRole"]>, name: string | RegExp) {
  await scope.getByRole("button", { name }).click();
  await scope.getByRole("button", { name: "¿Seguro? Tocá de nuevo" }).click();
}

test.describe("administración", () => {
  test("alguien que no es administrador no ve la pantalla ni puede usar las funciones", async ({ page, context, baseURL }) => {
    const b = await createBusiness("noadmin", "basico", "trial");
    expect((await b.owner.client.rpc("admin_businesses")).error?.code).toBe("42501");
    const confirm = await b.owner.client.rpc("admin_confirm_payment", { p_business_id: b.businessId, p_mode: "mes" });
    expect(confirm.error?.code).toBe("42501");
    const extend = await b.owner.client.rpc("admin_extend_access", { p_business_id: b.businessId, p_days: 7 });
    expect(extend.error?.code).toBe("42501");
    expect((await readBusiness(b)).last_paid_at).toBeNull();

    await useSession(context, b.owner, baseURL!);
    await page.goto("/dashboard");
    await expect(page.getByRole("link", { name: "Administración" })).toHaveCount(0);
    await page.getByRole("button", { name: "Tu cuenta" }).click();
    await expect(page.getByRole("menuitem", { name: "Configuración" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Administración" })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "No encontramos esta página" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Administración" })).toHaveCount(0);
  });

  test("el administrador confirma pagos, registra un mes y extiende la prueba", async ({ page, context, baseURL }) => {
    const admin = await createBusiness("admin");
    sql(`insert into private.platform_admins (user_id) values ('${admin.owner.userId}')`);

    // Uno en la prueba que pidió el Profesional, uno con Básico pagado que pasa al Profesional, uno en la prueba.
    const trial = await createBusiness("adm-prueba", "basico", "trial");
    must(await trial.owner.client.rpc("request_plan", { p_plan: "profesional" }), "pedir plan");
    const upgrade = await paidBusiness("adm-sube", "basico");
    must(await upgrade.owner.client.rpc("request_plan", { p_plan: "profesional" }), "pedir plan");
    const extra = await createBusiness("adm-extra", "basico", "trial");
    const upgradeBefore = await readBusiness(upgrade);
    const trialBefore = await readBusiness(trial);
    const extraBefore = await readBusiness(extra);

    await useSession(context, admin.owner, baseURL!);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Administración" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pagos pendientes" })).toBeVisible();

    // Básico pagado → Profesional: solo la diferencia, mantiene el vencimiento.
    await search(page, upgrade.slug);
    const upCard = page.getByRole("listitem", { name: "Pago pendiente de Barbería El Centro" });
    await expect(upCard).toHaveCount(1);
    await expect(upCard).toContainText("Diferencia: Gs. 70.000");
    await expect(upCard.getByRole("button", { name: "Confirmar mes completo · Gs. 149.000" })).toBeVisible();
    await confirmTwice(page, upCard, "Confirmar diferencia · Gs. 70.000");
    await expect(upCard).toHaveCount(0);
    const up = await readBusiness(upgrade);
    expect(up.plan).toBe("profesional");
    expect(up.requested_plan).toBeNull();
    expect(up.access_until).toBe(upgradeBefore.access_until);
    expect(new Date(up.last_paid_at!).getTime()).toBeGreaterThan(new Date(upgradeBefore.last_paid_at!).getTime());

    // Prueba → Profesional: mes completo, un mes más desde el fin de la prueba.
    await search(page, trial.slug);
    const trialCard = page.getByRole("listitem", { name: "Pago pendiente de Barbería El Centro" });
    await expect(trialCard).toContainText("Plan Profesional");
    await expect(trialCard).toContainText("Gs. 149.000 por mes");
    await confirmTwice(page, trialCard, "Confirmar pago · Gs. 149.000");
    await expect(trialCard).toHaveCount(0);
    const tr = await readBusiness(trial);
    expect(tr.plan).toBe("profesional");
    expect(tr.last_paid_at).not.toBeNull();
    const added = new Date(tr.access_until!).getTime() - new Date(trialBefore.access_until!).getTime();
    expect(added).toBeGreaterThanOrEqual(28 * DAY_MS);
    expect(added).toBeLessThanOrEqual(31 * DAY_MS);
    // Ya no está en la prueba: en la lista figura activo.
    await expect(page.getByRole("listitem", { name: "Barbería El Centro", exact: true })).toContainText("Activo hasta el");

    // +7 días de prueba.
    await search(page, extra.slug);
    const row = page.getByRole("listitem", { name: "Barbería El Centro", exact: true });
    await expect(row).toContainText("Prueba · quedan 14 días");
    await confirmTwice(page, row, "+7 días");
    await expect(row).toContainText("Prueba · quedan 21 días");
    const ex = await readBusiness(extra);
    expect(new Date(ex.access_until!).getTime() - new Date(extraBefore.access_until!).getTime()).toBe(7 * DAY_MS);
    expect(ex.last_paid_at).toBeNull();

    // Registrar un mes (renovación del Básico) en ese mismo negocio.
    await confirmTwice(page, row, "Pagó 1 mes · Gs. 79.000");
    await expect(row).toContainText("Activo hasta el");
    expect((await readBusiness(extra)).plan).toBe("basico");

    // El buscador no encuentra lo que no existe.
    await search(page, "no-existe-este-negocio");
    await expect(page.getByText("Ningún negocio coincide")).toBeVisible();
  });

  test("historial de pagos: queda anotado, suma en el resumen y se puede deshacer", async ({ page, context, baseURL }) => {
    const admin = await createBusiness("admin-hist");
    sql(`insert into private.platform_admins (user_id) values ('${admin.owner.userId}')`);
    const b = await createBusiness("hist", "basico", "trial");
    must(await b.owner.client.rpc("request_plan", { p_plan: "profesional" }), "pedir plan");
    const before = await readBusiness(b);

    await useSession(context, admin.owner, baseURL!);
    await page.goto("/admin");
    const cobrado = page.locator("dl > div", { hasText: "Cobrado en" });
    const totalBefore = Number((await cobrado.locator("dd").first().innerText()).replace(/\D/g, ""));

    await search(page, b.slug);
    const card = page.getByRole("listitem", { name: "Pago pendiente de Barbería El Centro" });
    await confirmTwice(page, card, "Confirmar pago · Gs. 149.000");
    await expect(card).toHaveCount(0);

    // Suma en "Cobrado en …" y aparece en el historial.
    await expect
      .poll(async () => Number((await cobrado.locator("dd").first().innerText()).replace(/\D/g, "")))
      .toBe(totalBefore + 149_000);
    await page.getByRole("tab", { name: "Pagos" }).click();
    const payment = page.getByRole("listitem", { name: "Pago de Barbería El Centro", exact: true });
    await expect(payment).toContainText("Profesional · Mes completo");
    await expect(payment).toContainText("Gs. 149.000");

    // Deshacer: vuelve a la prueba con el pedido pendiente.
    await confirmTwice(page, payment, "Deshacer");
    await expect(payment).toContainText("Deshecho");
    const after = await readBusiness(b);
    expect(after).toEqual(before);
    await expect(page.getByRole("listitem", { name: "Pago pendiente de Barbería El Centro" })).toHaveCount(1);
    await expect
      .poll(async () => Number((await cobrado.locator("dd").first().innerText()).replace(/\D/g, "")))
      .toBe(totalBefore);

    // Alguien que no es administrador no ve el historial.
    expect((await b.owner.client.rpc("admin_payments")).error?.code).toBe("42501");
  });

  test("seguimiento: grupos con su mensaje de WhatsApp y el uso de cada negocio", async ({ page, context, baseURL }) => {
    const admin = await createBusiness("admin-seg");
    sql(`insert into private.platform_admins (user_id) values ('${admin.owner.userId}')`);

    // Prueba que termina en 2 días, con un turno cargado.
    const ending = await createBusiness("seg-termina", "basico", "trial");
    sql(`update public.businesses set access_until = now() + interval '2 days' where id = '${ending.businessId}'`);
    const client = must(
      await ending.owner.client.from("clients").insert({ business_id: ending.businessId, full_name: "Ana Benítez", phone: "0981 111 333" }).select("id").single(),
      "cliente",
    );
    must(
      await ending.owner.client.rpc("create_appointment", {
        p_member_id: ending.memberId,
        p_client_id: client.id,
        p_service_id: ending.services.corte,
        p_date: addDays(todayPY(), 2),
        p_time: "09:00",
      }),
      "turno",
    );
    // Creado hace 3 días y sin ningún turno.
    const unused = await createBusiness("seg-sinusar", "basico", "trial");
    sql(`update public.businesses set created_at = now() - interval '3 days' where id = '${unused.businessId}'`);

    await useSession(context, admin.owner, baseURL!);
    await page.goto("/admin");
    const filters = page.getByRole("group", { name: "Seguimiento" });
    const row = page.getByRole("listitem", { name: "Barbería El Centro", exact: true });

    await filters.getByRole("button", { name: /Prueba por terminar/ }).click();
    await search(page, ending.slug);
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("Turnos en 30 días1");
    await expect(row).toContainText("Turnos en total1");
    await expect(row).toContainText("Servicios2");
    await expect(row).toContainText("Última entradahoy");
    const endingHref = await row.getByRole("link", { name: /WhatsApp/ }).getAttribute("href");
    expect(decodeURIComponent(endingHref!)).toContain('Tu prueba gratis de "Barbería El Centro" termina el');
    await search(page, unused.slug);
    await expect(page.getByText("Ningún negocio coincide")).toBeVisible(); // no está en ese grupo

    await filters.getByRole("button", { name: /Sin usar/ }).click();
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("Turnos en 30 días0");
    await expect(row).toContainText("Turnos en total0");
    const unusedHref = await row.getByRole("link", { name: /WhatsApp/ }).getAttribute("href");
    expect(decodeURIComponent(unusedHref!)).toContain("todavía no cargaste turnos");

    // "Todos" vuelve a mostrar la lista completa.
    await filters.getByRole("button", { name: /Todos/ }).click();
    await search(page, "");
    await expect(page.getByRole("list", { name: "Todos los negocios" }).getByRole("listitem")).not.toHaveCount(0);
  });

  test("ajustes: link en el panel, cancelar pedido y editar plan y vencimiento", async ({ page, context, baseURL }) => {
    const admin = await createBusiness("admin-ajus");
    sql(`insert into private.platform_admins (user_id) values ('${admin.owner.userId}')`);
    const b = await createBusiness("ajus", "basico", "trial");
    must(await b.owner.client.rpc("request_plan", { p_plan: "profesional" }), "pedir plan");
    expect((await b.owner.client.rpc("admin_cancel_request", { p_business_id: b.businessId })).error?.code).toBe("42501");

    // En el menú lateral (computadora), debajo de Configuración, y desde el menú de la cuenta.
    await useSession(context, admin.owner, baseURL!);
    await page.goto("/dashboard");
    const sideLink = page.getByRole("complementary").getByRole("link", { name: "Administración" });
    if (await page.getByRole("complementary").isVisible()) {
      await sideLink.click();
      await page.waitForURL("**/admin");
      await page.getByRole("link", { name: "Ir a mi panel" }).click();
      await page.waitForURL("**/dashboard");
    }
    await page.getByRole("button", { name: "Tu cuenta" }).click();
    await page.getByRole("menuitem", { name: "Administración" }).click();
    await page.waitForURL("**/admin");

    // Cancelar el pedido: deja de estar pendiente y no anota ningún pago.
    await search(page, b.slug);
    const card = page.getByRole("listitem", { name: "Pago pendiente de Barbería El Centro" });
    await confirmTwice(page, card, "Cancelar pedido");
    await expect(card).toHaveCount(0);
    expect((await readBusiness(b)).requested_plan).toBeNull();

    // Empresa sin vencimiento.
    const row = page.getByRole("listitem", { name: "Barbería El Centro", exact: true });
    await row.getByRole("button", { name: "Editar plan" }).click();
    const form = page.getByRole("form", { name: "Editar Barbería El Centro" });
    await form.getByLabel("Plan").selectOption("empresa");
    await form.getByLabel("Sin vencimiento").check();
    await form.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(form).toHaveCount(0);
    await expect(row).toContainText("Empresa");
    await expect(row).toContainText("Sin vencimiento");
    await expect(row.getByRole("button", { name: "+7 días" })).toHaveCount(0);
    let after = await readBusiness(b);
    expect(after).toMatchObject({ plan: "empresa", access_until: null, last_paid_at: null });

    // Básico con fecha: vence al terminar ese día en Paraguay.
    await row.getByRole("button", { name: "Editar plan" }).click();
    await form.getByLabel("Plan").selectOption("basico");
    await form.getByLabel("Sin vencimiento").uncheck();
    await form.getByLabel("Vence el").fill("2030-01-18");
    await form.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(form).toHaveCount(0);
    after = await readBusiness(b);
    expect(after.plan).toBe("basico");
    expect(new Date(after.access_until!).toISOString()).toBe("2030-01-19T02:59:59.000Z");
  });

  test("cambio de plan: el Básico pagado paga la diferencia y el Profesional baja al vencer", async ({ page, context, baseURL }) => {
    const basic = await paidBusiness("sube", "basico");
    await useSession(context, basic.owner, baseURL!);
    await page.goto("/plan");
    await expect(page.getByText("Pagás solo la diferencia: Gs. 70.000.")).toBeVisible();
    await page.getByRole("button", { name: "Elegir Profesional" }).click();
    await page.waitForURL("**/plan/pago");
    await expect(page.getByRole("heading", { name: "Pasate al Profesional" })).toBeVisible();
    await expect(page.getByText("Transferí Gs. 70.000 y mandanos el comprobante")).toBeVisible();
    const href = await page.locator("a", { hasText: "Pedir los datos de pago por WhatsApp" }).getAttribute("href");
    expect(decodeURIComponent(href!)).toContain("pagando la diferencia (Gs. 70.000)");
    // Sigue con su Básico mientras tanto (no es prueba).
    await page.goto("/dashboard");
    await expect(page.getByRole("status").filter({ hasText: "Esperando la confirmación" })).toContainText(
      "Tu plan actual vence en 20 días.",
    );

    const pro = await paidBusiness("baja", "profesional");
    await useSession(context, pro.owner, baseURL!);
    await page.goto("/plan");
    await expect(page.getByText("Seguís con tu plan actual hasta el")).toBeVisible();
    await page.getByRole("button", { name: "Elegir Básico" }).click();
    await page.waitForURL("**/plan/pago");
    await expect(page.getByRole("heading", { name: "Pasate al Básico" })).toBeVisible();
    await expect(page.getByText("Cuando venza tu plan, transferí Gs. 79.000")).toBeVisible();
    expect((await readBusiness(pro)).plan).toBe("profesional");
  });
});
