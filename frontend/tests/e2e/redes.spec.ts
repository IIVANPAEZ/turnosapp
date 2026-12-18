import { expect, test } from "@playwright/test";
import { createBusiness, sql, useSession } from "./support";

test("redes: son opcionales, se cargan con @usuario o link y se ven como botones en la página de reservas", async ({ page, context, baseURL }) => {
  const b = await createBusiness("redes");
  // Sin redes: no hay fila de redes.
  await page.goto(`/${b.slug}`);
  await expect(page.getByRole("heading", { name: "Barbería El Centro" })).toBeVisible();
  await expect(page.getByRole("list", { name: /^Redes de/ })).toHaveCount(0);

  await useSession(context, b.owner, baseURL!);
  await page.goto("/dashboard/configuracion");
  await page.getByLabel(/^Facebook/).fill("https://www.instagram.com/otra-red");
  await page.getByRole("button", { name: /Guardar cambios/ }).first().click();
  await expect(page.getByText("Escribí tu usuario de Facebook (por ejemplo @tunegocio) o pegá el link de tu perfil.")).toBeVisible();

  await page.getByLabel(/^Instagram/).fill("@barberia.elcentro");
  await page.getByLabel(/^TikTok/).fill("https://www.tiktok.com/@barberia.py?lang=es");
  await page.getByLabel(/^Facebook/).fill("");
  await page.getByRole("button", { name: /Guardar cambios/ }).first().click();
  await expect(page.getByText(/Cambios guardados|Guardado/).first()).toBeVisible();
  // Se guarda solo el usuario.
  const row = sql(`select instagram, tiktok, facebook from public.businesses where id = '${b.businessId}'`);
  expect(row).toMatch(/"instagram":\s*"barberia\.elcentro"/);
  expect(row).toMatch(/"tiktok":\s*"barberia\.py"/);
  expect(row).toMatch(/"facebook":\s*null/);

  await context.clearCookies();
  await page.goto(`/${b.slug}`);
  const socials = page.getByRole("list", { name: "Redes de Barbería El Centro" }).filter({ visible: true });
  await expect(socials.getByRole("link", { name: "Instagram de Barbería El Centro" })).toHaveAttribute("href", "https://www.instagram.com/barberia.elcentro");
  await expect(socials.getByRole("link", { name: "TikTok de Barbería El Centro" })).toHaveAttribute("href", "https://www.tiktok.com/@barberia.py");
  await expect(socials.getByRole("link", { name: /Facebook/ })).toHaveCount(0);
});
