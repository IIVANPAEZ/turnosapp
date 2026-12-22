import { expect, test } from "@playwright/test";
import { createBusiness, useSession } from "./support";

test("un cliente reserva desde la página pública y el negocio lo confirma", async ({ page, context, baseURL }) => {
  const b = await createBusiness("reserva");

  // Cliente sin sesión, que ya reservó antes en este navegador (nombre y celular recordados)
  await page.addInitScript(() =>
    localStorage.setItem("turnosapp:cliente", JSON.stringify({ name: "Rosa Online", phone: "0985 777 888" })),
  );
  await page.goto(`/${b.slug}`);
  await expect(page.getByRole("heading", { name: "Barbería El Centro" })).toBeVisible();
  // Abierto/cerrado junto al nombre; el horario de la semana en la tarjeta del negocio (hoy destacado, domingo cerrado).
  await expect(page.getByText(/^(Abierto ahora · hasta las|Cerrado · abre|Cerrado por ahora)/)).toBeVisible();
  const hours = page.getByRole("list", { name: "Horario de atención" });
  await expect(hours.getByRole("listitem")).toHaveCount(7);
  await expect(hours.locator('[aria-current="date"]')).toContainText("Hoy");
  await expect(hours.getByRole("listitem").last()).toHaveText(/Domingo\s*Cerrado/);
  // Mientras se reserva no hay mapa: la dirección va compacta con "Cómo llegar" (el mapa aparece al confirmar).
  await expect(page.getByRole("radiogroup", { name: "Servicio" })).toBeVisible();
  await expect(page.locator('[aria-current="step"]')).toContainText("Servicio");
  await page.getByRole("radio", { name: /Barba/ }).click();
  await expect(page.locator('[aria-current="step"]')).toContainText("Día y horario");
  // Vista por semana: elige sola el primer día con lugar
  await expect(page.getByRole("button", { name: "Semana siguiente" })).toBeVisible();
  const slot = page.locator("#paso-horario button[aria-pressed]").first();
  await expect(slot).toBeVisible();
  const time = (await slot.innerText()).trim();
  await slot.click();
  await page.getByRole("button", { name: "Continuar" }).click();
  // "Continuar" solo abre el paso 3: no reserva hasta tocar "Confirmar reserva".
  await expect(page.getByLabel("Nombre y apellido")).toHaveValue("Rosa Online");
  await page.waitForTimeout(500);
  await expect(page.getByText("¡Listo, tu turno está reservado!")).toHaveCount(0);
  await page.getByLabel("Nombre y apellido").fill("Rosa Online");
  await page.getByLabel("Celular (WhatsApp)").fill("0985 777 888");
  await page.getByRole("button", { name: "Confirmar reserva" }).click();
  await expect(page.getByText("¡Listo, tu turno está reservado!")).toBeVisible();
  await expect(page.getByText("Por confirmar")).toBeVisible();
  await expect(page.getByText(time).first()).toBeVisible();
  // "Ver mi turno" lleva al link del cliente
  await page.getByRole("link", { name: "Ver mi turno" }).click();
  await expect(page.getByText("Hola Rosa, este es tu turno")).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirmo que voy" })).toBeVisible();

  // El negocio la ve en Inicio y la confirma
  await useSession(context, b.owner, baseURL!);
  await page.goto("/dashboard");
  await expect(page.getByText("Tenés 1 reserva online por confirmar")).toBeVisible();
  // Solo en la tarjeta de reservas online (si la reserva cayó hoy, también aparece en "Hoy").
  const row = page.locator("section", { hasText: /reservas? online/i }).locator("li", { hasText: "Rosa Online" });
  await row.getByRole("button", { name: "Confirmar", exact: true }).click();
  await expect(row.getByText("Confirmado")).toBeVisible();
});

test("página pública: semanas con flechas, link inexistente y reservas pausadas", async ({ page }) => {
  const b = await createBusiness("semanas");
  await page.goto(`/${b.slug}`);
  await page.getByRole("radio", { name: /Corte/ }).click();
  const next = page.getByRole("button", { name: "Semana siguiente" });
  const title = next.locator("..");
  const before = await title.innerText();
  await next.click();
  await expect(title).not.toHaveText(before);
  await expect(page.getByRole("button", { name: "Semana anterior" })).toBeEnabled();

  await page.goto(`/pw-no-existe-${Date.now()}`);
  await expect(page.getByText("No encontramos esta página")).toBeVisible();

  await b.owner.client.from("businesses").update({ booking_enabled: false }).eq("id", b.businessId);
  await page.goto(`/${b.slug}`);
  await expect(page.getByText("Las reservas online están pausadas")).toBeVisible();
  // La página pública no ofrece instalar el panel
  await expect(page.locator('link[rel="manifest"]')).toHaveCount(0);
});
