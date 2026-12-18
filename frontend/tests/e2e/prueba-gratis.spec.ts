import { expect, test } from "@playwright/test";
import { addDays, anonClient, createBusiness, must, sql, todayPY, useSession, type Business } from "./support";

/** Cambia el vencimiento del acceso (como TurnoPy cuando el negocio paga o como si pasaran los días). */
const setAccess = (b: Business, expr: string) =>
  sql(`update public.businesses set access_until = ${expr} where id = '${b.businessId}'`);

/** Reserva online en el primer horario libre. Devuelve el error de la base, si hay. */
async function tryBookOnline(b: Business) {
  const anon = anonClient();
  const slots = must(
    await anon.rpc("public_availability", { p_slug: b.slug, p_service_id: b.services.barba, p_from: addDays(todayPY(), 2), p_days: 10 }),
    "horarios",
  );
  const first = slots[0];
  if (!first) throw new Error("No hay horarios libres");
  const { error } = await anon.rpc("book_appointment", {
    p_slug: b.slug,
    p_service_id: b.services.barba,
    p_date: first.day,
    p_time: first.slot.slice(0, 5),
    p_name: "Lucia Prueba",
    p_phone: "0985 777 222",
  });
  return error?.message ?? null;
}

test.describe("prueba gratis de 14 días", () => {
  test("en la prueba: aviso con los días y Elegir plan → seguir con la prueba", async ({ page, context, baseURL }) => {
    const b = await createBusiness("prueba", "basico", "trial");
    await useSession(context, b.owner, baseURL!);

    await page.goto("/dashboard");
    const banner = page.getByRole("status").filter({ hasText: "de prueba gratis" });
    await expect(banner).toContainText("Te quedan 14 días de prueba gratis.");
    await banner.getByRole("link", { name: "Elegir plan" }).click();

    await page.waitForURL("**/plan");
    await expect(page.getByRole("heading", { name: "Elegí tu plan" })).toBeVisible();
    await expect(page.getByText("Tu prueba gratis termina en 14 días.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Elegir Básico" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Elegir Profesional" })).toBeVisible();
    await page.getByRole("button", { name: "Seguir con la prueba" }).click();
    await page.waitForURL("**/dashboard");

    // Últimos días: el aviso sigue (en color de alerta) con el singular bien escrito.
    setAccess(b, "now() + interval '20 hours'");
    await page.reload();
    await expect(page.getByRole("status").filter({ hasText: "de prueba gratis" })).toContainText("Te queda 1 día de prueba gratis.");
  });

  test("plan pago desde el alta: Pagá tu plan → panel esperando el pago → TurnoPy confirma", async ({ page, context, baseURL }) => {
    const b = await createBusiness("pago", "basico", "trial");
    await useSession(context, b.owner, baseURL!);

    // Llega a "Elegí tu plan" con el Profesional marcado (lo eligió en la landing).
    await page.goto("/plan?bienvenida=1&plan=profesional");
    await expect(page.getByRole("heading", { name: "¡Tu negocio está listo! Elegí cómo seguir" })).toBeVisible();
    await expect(page.getByText("Elegiste este")).toBeVisible();
    await page.getByRole("button", { name: "Elegir Profesional" }).click();

    // Pagá tu plan: los datos se piden por WhatsApp; mientras tanto, la prueba (con lo del Básico).
    await page.waitForURL("**/plan/pago");
    await expect(page.getByRole("heading", { name: "Pagá tu plan Profesional" })).toBeVisible();
    await expect(page.getByText("Gs. 159.000 por mes, por transferencia bancaria.")).toBeVisible();
    const chat = page.locator("a", { hasText: "Pedir los datos de pago por WhatsApp" });
    const href = decodeURIComponent((await chat.getAttribute("href"))!);
    expect(href).toContain("https://wa.me/595994898076?text=");
    expect(href).toContain('elegí el plan Profesional de TurnoPy (Gs. 159.000 por mes) para mi negocio "Barbería Don Ivan"');
    await expect(page.getByText("Lo del Profesional se activa al confirmar el pago.")).toBeVisible();
    await page.locator("a", { hasText: "Ir a mi panel" }).click();

    await page.waitForURL("**/dashboard");
    const banner = page.getByRole("status").filter({ hasText: "Esperando la confirmación" });
    await expect(banner).toContainText("Esperando la confirmación de tu pago del plan Profesional. Mientras tanto te quedan 14 días de prueba.");
    // Todavía con lo del Básico: Ingresos es del Profesional.
    await page.goto("/dashboard/ingresos");
    await expect(page.getByText("Ingresos es del plan Profesional")).toBeVisible();
    // "Pasar a Profesional" ya no va a WhatsApp: lleva a Elegí tu plan, donde figura pendiente.
    await page.locator("a", { hasText: "Pasar a Profesional" }).click();
    await page.waitForURL("**/plan?plan=profesional");

    // /plan lo muestra pendiente; cambiar a la prueba lo cancela.
    await expect(page.getByText("Pendiente de pago")).toBeVisible();
    await page.getByRole("button", { name: "Seguir con la prueba" }).click();
    await page.waitForURL("**/dashboard");
    await expect(page.getByRole("status").filter({ hasText: "Esperando la confirmación" })).toHaveCount(0);
    await page.goto("/plan/pago");
    await page.waitForURL("**/plan");

    // Lo vuelve a elegir y TurnoPy confirma el pago: Profesional por un mes, sin avisos.
    await page.getByRole("button", { name: "Elegir Profesional" }).click();
    await page.waitForURL("**/plan/pago");
    sql(
      `update public.businesses set plan = requested_plan, access_until = greatest(now(), coalesce(access_until, now())) + interval '1 month', requested_plan = null, plan_requested_at = null where id = '${b.businessId}'`,
    );
    await page.goto("/dashboard");
    await expect(page.getByRole("status").filter({ hasText: /Esperando|prueba gratis|Tu plan vence/ })).toHaveCount(0);
    await page.goto("/dashboard/ingresos");
    await expect(page.getByText("Ingresos es del plan Profesional")).toHaveCount(0);
  });

  test("prueba vencida: el panel manda a /plan, se pausan las reservas y al pagar vuelve todo", async ({ page, context, baseURL }) => {
    const b = await createBusiness("vencida", "basico", "trial");
    expect(await tryBookOnline(b)).toBeNull(); // en la prueba se reserva normal
    const client = must(
      await b.owner.client.from("clients").insert({ business_id: b.businessId, full_name: "Ana Benítez", phone: "0981 111 333" }).select("id").single(),
      "cliente",
    );
    setAccess(b, "now() - interval '1 minute'");

    // Base: reservas online pausadas (y así se ven en la página pública), y no se cargan turnos.
    expect(await tryBookOnline(b)).toBe("booking_disabled");
    const pub = must(await anonClient().rpc("public_business", { p_slug: b.slug }), "negocio público");
    expect(pub[0].booking_enabled).toBe(false);
    const manual = await b.owner.client.rpc("create_appointment", {
      p_member_id: b.memberId,
      p_client_id: client.id,
      p_service_id: b.services.corte,
      p_date: addDays(todayPY(), 2),
      p_time: "09:00",
    });
    expect(manual.error?.message).toBe("access_expired");

    // Panel: cualquier pantalla manda a elegir plan.
    await useSession(context, b.owner, baseURL!);
    for (const path of ["/dashboard", "/dashboard/agenda", "/dashboard/configuracion"]) {
      await page.goto(path);
      await page.waitForURL("**/plan");
    }
    await expect(page.getByRole("heading", { name: "Tu prueba gratis terminó" })).toBeVisible();
    await expect(page.getByText("Tus turnos, clientes y servicios siguen guardados.")).toBeVisible();
    await expect(page.getByText("Mientras tanto, tus reservas online están pausadas.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Volver al panel" })).toHaveCount(0);

    // TurnoPy recibe la transferencia: extiende un mes. Vuelve el panel, sin aviso (faltan más de 5 días).
    setAccess(b, "now() + interval '1 month'");
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("status").filter({ hasText: /prueba gratis|Tu plan vence/ })).toHaveCount(0);
    expect(await tryBookOnline(b)).toBeNull();

    // Plan pago por vencer (un negocio de hace más de un mes): avisa y ofrece renovar.
    sql(
      `update public.businesses set created_at = now() - interval '40 days', access_until = now() + interval '3 days' - interval '1 hour' where id = '${b.businessId}'`,
    );
    await page.reload();
    const banner = page.getByRole("status").filter({ hasText: "Tu plan vence" });
    await expect(banner).toContainText("Tu plan vence en 3 días.");
    await banner.getByRole("link", { name: "Renovar" }).click();
    await page.waitForURL("**/plan");
    await expect(page.getByText("Tu plan actual")).toBeVisible();
    await expect(page.getByRole("button", { name: "Renovar Básico" })).toBeVisible();
  });

  test("negocio sin vencimiento: sin aviso y /plan muestra su plan", async ({ page, context, baseURL }) => {
    const b = await createBusiness("sinvenc");
    await useSession(context, b.owner, baseURL!);
    await page.goto("/dashboard");
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: /prueba gratis|Tu plan vence/ })).toHaveCount(0);
    await page.goto("/plan");
    await expect(page.getByText("Estás en el plan Profesional.")).toBeVisible();
  });
});
