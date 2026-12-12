import { expect, test } from "@playwright/test";
import { createAccount, createBusiness, PASSWORD, useSession } from "./support";

/** Por ahora no hay registro público: la landing y /registro llevan a pedir la cuenta por WhatsApp. */
test("registro cerrado: la cuenta se pide por WhatsApp", async ({ page }) => {
  await page.goto("/");
  await page.locator("a", { hasText: "Quiero mi cuenta" }).first().click();
  await page.waitForURL("**/registro");
  await expect(page.getByRole("heading", { name: "Pedí tu cuenta" })).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0); // sin formulario
  const chat = page.locator("a", { hasText: "Pedir mi cuenta por WhatsApp" });
  const href = decodeURIComponent((await chat.getAttribute("href"))!);
  expect(href).toContain("https://wa.me/595994898076?text=");
  expect(href).toContain("quiero mi cuenta de TurnoPy");
});

/** TurnoPy crea la cuenta (sin nombre); la persona entra, pone su nombre y carga su negocio. */
test("cuenta creada por TurnoPy → ingresar → alta del negocio → panel", async ({ page }) => {
  const email = await createAccount("alta", null);
  await page.goto("/login");
  await page.getByLabel("Email o usuario").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Ingresar" }).click();

  await page.waitForURL("**/onboarding");
  await page.getByLabel("Tu nombre y apellido").fill("Laura Giménez");
  await page.getByLabel("Nombre del negocio").fill("Estudio Laura");
  await page.getByLabel("Dirección de tu página").fill(`pw-estudio-${Date.now()}`);
  await page.getByText("Belleza y estética").click();
  await expect(page.getByText("Disponible", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Crear mi negocio" }).click();

  await page.waitForURL("**/dashboard");
  await expect(page.getByRole("heading", { name: /, Laura$/ })).toBeVisible();
  await expect(page.getByText("Primeros pasos")).toBeVisible();
});

test("sin sesión, el panel manda al login", async ({ page }) => {
  await page.goto("/dashboard/agenda");
  await page.waitForURL("**/login**");
  await expect(page.getByRole("button", { name: /Ingresar|Entrar/ })).toBeVisible();
});

/** Recuperar contraseña: por ahora es por WhatsApp con soporte (no hay correo propio). */
test("recuperar contraseña lleva al WhatsApp de soporte", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: /olvidaste/i }).click();
  await page.waitForURL("**/recuperar");
  const chat = page.locator("a", { hasText: "Escribir por WhatsApp" });
  await expect(chat).toBeVisible();
  const href = decodeURIComponent((await chat.getAttribute("href"))!);
  expect(href).toContain("https://wa.me/595994898076?text=");
  expect(href).toContain("recuperar la contraseña");
  await expect(page.getByRole("textbox")).toHaveCount(0); // ya no hay formulario por email
});

/** Configuración → Tu acceso: elegir usuario y cambiar la contraseña provisoria; después se entra con ambos. */
test("elegir usuario y cambiar la contraseña, e ingresar con ellos", async ({ page, context, baseURL }) => {
  const b = await createBusiness("acceso");
  await useSession(context, b.owner, baseURL!);
  const username = `pw.${Date.now().toString(36)}`;
  const newPassword = "OtraClave-2026";

  await page.goto("/dashboard/configuracion");
  await page.getByLabel("Usuario", { exact: true }).fill(username.toUpperCase());
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText(`Listo: ya podés ingresar con “${username}”.`)).toBeVisible();

  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await page.getByLabel("Contraseña actual").fill("no-es-esta");
  await page.getByLabel("Nueva", { exact: true }).fill(newPassword);
  await page.getByLabel("Repetí la nueva").fill(newPassword);
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(page.getByText("La contraseña actual no es correcta.")).toBeVisible();
  await page.getByLabel("Contraseña actual").fill(PASSWORD);
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(page.getByText("Listo: tu contraseña nueva ya funciona.")).toBeVisible();

  // Sin sesión: con la contraseña vieja ya no entra; un usuario que no existe da el mismo mensaje.
  await context.clearCookies();
  await page.goto("/login");
  const login = async (who: string, password: string) => {
    await page.getByLabel("Email o usuario").fill(who);
    await page.getByLabel("Contraseña", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Ingresar" }).click();
  };
  await login(username, PASSWORD);
  await expect(page.getByText("Email/usuario o contraseña incorrectos.")).toBeVisible();
  await login("no.existe.este.usuario", newPassword);
  await expect(page.getByText("Email/usuario o contraseña incorrectos.")).toBeVisible();
  await login(username.toUpperCase(), newPassword);
  await page.waitForURL("**/dashboard");
});
