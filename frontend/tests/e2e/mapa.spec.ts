import { expect, test } from "@playwright/test";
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
