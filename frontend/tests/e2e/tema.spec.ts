import { expect, test } from "@playwright/test";
import { createBusiness, useSession } from "./support";

/** Un solo tema (blanco + azul rey): no hay selector y el modo oscuro del sistema no lo cambia. */
test("tema único: igual con el sistema en modo oscuro y sin selector de tema", async ({ page, context, baseURL }) => {
  const b = await createBusiness("tema");
  await useSession(context, b.owner, baseURL!);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: /Buen(os|as)? (día|tardes|noches)/ })).toBeVisible();

  const colors = await page.evaluate(() => ({
    body: getComputedStyle(document.body).backgroundColor,
    dark: document.documentElement.classList.contains("dark"),
  }));
  expect(colors).toEqual({ body: "rgb(234, 239, 247)", dark: false });

  await page.getByRole("button", { name: "Tu cuenta" }).click();
  await expect(page.getByRole("menuitem", { name: "Cerrar sesión" })).toBeVisible();
  await expect(page.getByText("Tema", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("menuitemradio")).toHaveCount(0);
});
