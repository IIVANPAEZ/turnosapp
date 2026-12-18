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

test("mapa: con el link de Maps se ve el mapa del local (computadora y celular)", async ({ page }) => {
  const b = await createBusiness("mapa-embed");
  const link = "https://www.google.com/maps/place/Asunci%C3%B3n/@-25.28,-57.63,15z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d-25.2637!4d-57.5759";
  await b.owner.client.from("businesses").update({ maps_url: link }).eq("id", b.businessId);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/${b.slug}`);
  // Uno para el celular (encabezado) y otro para la computadora (columna izquierda): se ve uno solo.
  const map = page.getByTitle("Mapa de Barbería El Centro").filter({ visible: true });
  await expect(map).toBeVisible();
  await expect(map).toHaveAttribute("src", /q=-25\.2637,-57\.5759/);

  // Celular: vista previa que abre Google Maps al tocarla.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(map).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver Barbería El Centro en Google Maps" })).toHaveAttribute("href", link);
  await expect(map).toHaveCount(1);

  // Sin link: no hay mapa.
  await b.owner.client.from("businesses").update({ maps_url: null }).eq("id", b.businessId);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTitle("Mapa de Barbería El Centro")).toHaveCount(0);
});
