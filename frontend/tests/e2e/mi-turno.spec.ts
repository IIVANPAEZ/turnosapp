import { expect, test, type Page } from "@playwright/test";
import { anonClient, createBusiness, must, nextWeekday, useSession, type Business } from "./support";

/** Reserva online (como un cliente) y devuelve el código del link "Mi turno". */
async function bookOnline(b: Business, name: string): Promise<string> {
  const day = nextWeekday();
  const anon = anonClient();
  const slots = must(
    await anon.rpc("public_availability", { p_slug: b.slug, p_service_id: b.services.barba, p_from: day, p_days: 1 }),
    "horarios",
  );
  must(
    await anon.rpc("book_appointment", {
      p_slug: b.slug,
      p_service_id: b.services.barba,
      p_date: day,
      p_time: slots[0].slot.slice(0, 5),
      p_name: name,
      p_phone: "0985 111 222",
    }),
    "reserva",
  );
  // Plazo corto, para que la prueba funcione a cualquier hora.
  must(await b.owner.client.from("businesses").update({ client_change_min_hours: 2 }).eq("id", b.businessId).select("id"), "plazo");
  const appt = must(
    await b.owner.client.from("appointments").select("manage_token").eq("business_id", b.businessId).is("rescheduled_to", null).single(),
    "turno",
  );
  return appt.manage_token;
}

const firstSlot = (page: Page) => page.locator("button[aria-pressed]").filter({ hasText: /^\d{2}:\d{2}$/ }).first();

test("el cliente confirma, cambia y cancela desde su link, y el negocio lo ve en Inicio", async ({ page, context, baseURL }) => {
  const b = await createBusiness("miturno");
  const token = await bookOnline(b, "Rosa Link");

  // El mensaje para pedir confirmación ya lleva el link.
  await useSession(context, b.owner, baseURL!);
  await page.goto("/dashboard");
  const chat = page.locator("li", { hasText: "Rosa Link" }).getByRole("link", { name: /Pedirle confirmación/ });
  expect(decodeURIComponent((await chat.getAttribute("href"))!)).toContain(`/t/${token}`);

  // El cliente, sin sesión
  await context.clearCookies();
  await page.goto(`/t/${token}`);
  await expect(page.getByText("Hola Rosa, este es tu turno")).toBeVisible();
  await expect(page.getByText("Por confirmar")).toBeVisible();

  await page.getByRole("button", { name: "Confirmo que voy" }).click();
  await expect(page.getByText("Confirmaste tu turno")).toBeVisible();
  await expect(page.getByText("Confirmado", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Cambiar horario" }).click();
  // La semana que viene: lejos del plazo para cancelar (2 h), sea la hora que sea.
  await page.getByRole("button", { name: "Semana siguiente" }).click();
  const slot = firstSlot(page);
  await expect(slot).toBeVisible();
  const newTime = (await slot.innerText()).trim();
  await slot.click();
  await page.getByRole("button", { name: "Cambiar turno" }).click();
  await expect(page.getByText("cambiaste el horario")).toBeVisible();
  await expect(page.getByText(newTime).first()).toBeVisible();

  await page.getByRole("button", { name: "Cancelar turno" }).click();
  await page.getByLabel(/Motivo/).fill("Me surgió un viaje");
  await page.getByRole("button", { name: "Sí, cancelar turno" }).click();
  await expect(page.getByText("cancelaste tu turno")).toBeVisible();
  await expect(page.getByText("Cancelado", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Reservar otro turno/ })).toBeVisible();

  // El negocio ve los avisos (el cambio de horario y la cancelación) y los marca como vistos.
  await useSession(context, b.owner, baseURL!);
  await page.goto("/dashboard");
  await expect(page.getByText("Tus clientes hicieron 2 cambios")).toBeVisible();
  await expect(page.getByText("cambió el horario")).toBeVisible();
  await expect(page.getByText("canceló su turno")).toBeVisible();
  await expect(page.getByText("Motivo: “Me surgió un viaje”")).toBeVisible();
  // Se oculta al instante; antes de recargar hay que esperar que el servidor lo guarde.
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/dashboard"));
  await page.getByRole("button", { name: "Marcar todo como visto" }).click();
  await expect(page.getByText("Tus clientes hicieron")).toHaveCount(0);
  await saved;
  await page.reload();
  await expect(page.getByText(/^(Buen día|Buenas tardes|Buenas noches), /)).toBeVisible();
  await expect(page.getByText("Tus clientes hicieron")).toHaveCount(0);
  await expect(page.getByText("Un cliente hizo un cambio")).toHaveCount(0);
});

test("link 'Mi turno': con reservas pausadas no deja cambiar el horario; link inválido", async ({ page }) => {
  const b = await createBusiness("miturno-pausa");
  const token = await bookOnline(b, "Ana Pausa");
  must(await b.owner.client.from("businesses").update({ booking_enabled: false }).eq("id", b.businessId).select("id"), "pausar");

  await page.goto(`/t/${token}`);
  await expect(page.getByText("Hola Ana, este es tu turno")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancelar turno" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cambiar horario" })).toHaveCount(0);
  await expect(page.getByText(/el horario no se puede cambiar desde acá/)).toBeVisible();

  // Aunque alguien llame a la función directo, la base lo rechaza.
  const r = await anonClient().rpc("client_reschedule_appointment", { p_token: token, p_date: nextWeekday(), p_time: "10:00" });
  expect(r.error?.message).toBe("booking_paused");

  await page.goto("/t/no-existe-este-codigo-xx");
  await expect(page.getByText("No encontramos este turno")).toBeVisible();
});

test("Configuración: plazo del link y mensaje propio de recordatorio", async ({ page, context, baseURL }) => {
  const b = await createBusiness("mensajes");
  await useSession(context, b.owner, baseURL!);
  await page.goto("/dashboard/configuracion");

  await page.getByRole("radio", { name: "Hasta 1 día antes" }).click();
  await page.getByRole("tab", { name: "Recordatorio" }).click();
  const box = page.getByLabel("Mensaje: Recordatorio");
  await box.fill("¡Hola! Te esperamos");
  await page.getByRole("button", { name: "Nombre", exact: true }).click();
  await box.press("End");
  await box.pressSequentially(" para tu turno de las ");
  await page.getByRole("button", { name: "Hora", exact: true }).click();
  await expect(box).toHaveValue("¡Hola! Te esperamos {nombre} para tu turno de las {hora}");
  // Vista previa con datos de ejemplo y el link al final
  await expect(page.getByText("¡Hola! Te esperamos María para tu turno de las 10:30")).toBeVisible();
  await expect(page.getByText(/Confirmá, cambiá o cancelá tu turno acá/)).toBeVisible();

  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados")).toBeVisible();
  let row = must(
    await b.owner.client.from("businesses").select("client_change_min_hours, message_reminder, message_confirmation").eq("id", b.businessId).single(),
    "negocio",
  );
  expect(row).toEqual({
    client_change_min_hours: 24,
    message_reminder: "¡Hola! Te esperamos {nombre} para tu turno de las {hora}",
    // Los que no se tocaron siguen con el texto de TurnoPy.
    message_confirmation: null,
  });

  // Volver al texto de TurnoPy
  await page.getByRole("button", { name: "Usar el texto de TurnoPy" }).click();
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados")).toBeVisible();
  row = must(await b.owner.client.from("businesses").select("client_change_min_hours, message_reminder, message_confirmation").eq("id", b.businessId).single(), "negocio");
  expect(row.message_reminder).toBeNull();
});
