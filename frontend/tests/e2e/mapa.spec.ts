import { expect, test, type Page } from "@playwright/test";
import { createBusiness, useSession } from "./support";

/** Sin link no hay "Cómo llegar"; el dueño pega el de Google Maps y sus clientes lo ven en la página de reservas. */
test("ubicación en el mapa: Configuración → Cómo llegar en la página de reservas", async ({ page, context, baseURL }) => {
  const b = await createBusiness("mapa");
  await page.goto(`/${b.slug}`);
  await expect(page.getByRole("heading", { name: "Barbería El Centro" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Cómo llegar" })).toHaveCount(0);

  await useSession(context, b.owner, baseURL!);
  await page.goto("/dashboard/configuracion");
  const field = page.getByLabel(/Ubicación en el mapa/);
  await field.fill("https://www.google.com/search?q=barberia");
  await page.getByRole("button", { name: /Guardar cambios/ }).first().click();
  await expect(page.getByText("Pegá el link que te da Google Maps al tocar Compartir.")).toBeVisible();
  // Como viene al compartir desde el celular: nombre del lugar y el link.
  await field.fill("Barbería El Centro https://maps.app.goo.gl/PwTest123");
  await page.getByRole("button", { name: /Guardar cambios/ }).first().click();
  await expect(page.getByText(/Cambios guardados|Guardado/).first()).toBeVisible();

  await page.goto(`/${b.slug}`);
  const link = page.getByRole("link", { name: "Cómo llegar" });
  await expect(link).toHaveAttribute("href", "https://maps.app.goo.gl/PwTest123");
  await expect(link).toHaveAttribute("target", "_blank");
});

/** Reserva el primer horario libre de Barba (la página ya abierta). */
async function book(page: Page) {
  await page.getByRole("radio", { name: /Barba/ }).click();
  await page.locator("#paso-horario button[aria-pressed]").first().click();
  await page.getByRole("button", { name: "Continuar" }).filter({ visible: true }).click();
  await page.getByLabel("Nombre y apellido").fill("Mapa Prueba");
  await page.getByLabel("Celular (WhatsApp)").fill("0985 777 888");
  await page.getByRole("button", { name: "Confirmar reserva" }).filter({ visible: true }).click();
  await expect(page.getByText("¡Listo, tu turno está reservado!")).toBeVisible();
}

test("mapa: mientras se reserva no hay mapa; al confirmar, el mapa del local (computadora y celular)", async ({ page }) => {
  const b = await createBusiness("mapa-embed");
  const link = "https://www.google.com/maps/place/Asunci%C3%B3n/@-25.28,-57.63,15z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d-25.2637!4d-57.5759";
  await b.owner.client.from("businesses").update({ maps_url: link }).eq("id", b.businessId);

  for (const [width, height] of [
    [1280, 900],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`/${b.slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Reservando: la dirección compacta con "Cómo llegar", sin mapa.
    await expect(page.getByRole("link", { name: /Cómo llegar/ }).filter({ visible: true })).toHaveAttribute("href", link);
    await expect(page.getByTitle("Mapa de Barbería El Centro")).toHaveCount(0);

    await book(page);
    // Confirmación: el mapa con el punto exacto del link del negocio y el botón para abrirlo.
    const where = page.getByRole("region", { name: "Dónde queda Barbería El Centro" });
    await where.scrollIntoViewIfNeeded();
    const map = where.getByTitle("Mapa de Barbería El Centro");
    await expect(map).toBeVisible();
    await expect(map).toHaveAttribute("src", /q=-25\.2637,-57\.5759/);
    await expect(where).toContainText("Av. España 1234 · Asunción");
    await expect(where.getByRole("link", { name: "Abrir en Google Maps" })).toHaveAttribute("href", link);
  }

  // Sin link: la dirección, sin mapa ni botón (no se inventa una ubicación).
  await b.owner.client.from("businesses").update({ maps_url: null }).eq("id", b.businessId);
  await page.goto(`/${b.slug}`);
  await book(page);
  const where = page.getByRole("region", { name: "Dónde queda Barbería El Centro" });
  await expect(where).toContainText("Av. España 1234 · Asunción");
  await expect(where.getByTitle("Mapa de Barbería El Centro")).toHaveCount(0);
  await expect(where.getByRole("link", { name: "Abrir en Google Maps" })).toHaveCount(0);
});
