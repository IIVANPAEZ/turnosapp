import { expect, test } from "@playwright/test";
import { createAccount, createBusiness, PASSWORD, useSession } from "./support";

/** Registro abierto: la landing lleva a crear la cuenta con el plan elegido (los datos de pago no se publican). */
test("landing → registro con el plan elegido", async ({ page }) => {
  await page.goto("/");
  await page.locator("a", { hasText: "Probá gratis 14 días" }).first().click();
  await page.waitForURL("**/registro?plan=prueba");
  await expect(page.getByRole("heading", { name: "Creá tu cuenta" })).toBeVisible();
  await expect(page.getByText("Probá TurnoPy gratis 14 días, sin tarjeta.")).toBeVisible();
  await expect(page.getByLabel("Email", { exact: true })).toBeVisible();

  await page.goto("/#precios");
  await page.locator("a", { hasText: "Elegir Básico" }).click();
  await page.waitForURL("**/registro?plan=basico");
  await expect(page.getByText("Elegiste el plan Básico.")).toBeVisible();
});

/** Registrarse con un email que ya tiene cuenta: no queda esperando un mail que no llega, se ofrece ingresar. */
test("registro con un email que ya tiene cuenta → Ingresá o recuperá tu contraseña", async ({ page }) => {
  const email = await createAccount("repetido");
  await page.goto("/registro?plan=basico");
  await page.getByLabel("Nombre y apellido").fill("Ivan Paez");
  await page.getByLabel("Email", { exact: true }).fill(email.toUpperCase());
  await page.getByLabel("Usuario (opcional)").fill("");
  await page.getByLabel("Contraseña", { exact: true }).fill("OtraClave-2026");
  await page.getByLabel("Repetí la contraseña").fill("OtraClave-2026");
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  const taken = page.getByRole("alert").filter({ hasText: "Ese email ya tiene una cuenta." });
  await expect(taken).toBeVisible();
  await expect(page.getByText("Te enviamos un email")).toHaveCount(0);
  await taken.getByRole("link", { name: "recuperá tu contraseña" }).click();
  await page.waitForURL("**/recuperar");
});

/** Alta del negocio sin plan elegido: "Elegí tu plan" con la prueba gratis, que lleva al panel. */
test("cuenta → alta del negocio → Elegí tu plan → prueba gratis → panel", async ({ page }) => {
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

  await page.waitForURL("**/plan?bienvenida=1");
  await expect(page.getByRole("heading", { name: "¡Tu negocio está listo! Elegí cómo seguir" })).toBeVisible();
  await page.getByRole("button", { name: "Empezar la prueba gratis" }).click();

  await page.waitForURL("**/dashboard");
  await expect(page.getByRole("heading", { name: /, Laura$/ })).toBeVisible();
  await expect(page.getByText("Primeros pasos")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "de prueba gratis" })).toContainText("Te quedan 14 días");
});

test("sin sesión, el panel manda al login", async ({ page }) => {
  await page.goto("/dashboard/agenda");
  await page.waitForURL("**/login**");
  await expect(page.getByRole("button", { name: /Ingresar|Entrar/ })).toBeVisible();
});

/** Recuperar contraseña: formulario por email (Resend) y, de respaldo, el WhatsApp de soporte. */
test("recuperar contraseña pide el email y ofrece WhatsApp de respaldo", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: /olvidaste/i }).click();
  await page.waitForURL("**/recuperar");
  await expect(page.getByRole("textbox")).toHaveCount(1); // el email
  const chat = page.locator("a", { hasText: "Escribinos por WhatsApp" });
  await expect(chat).toBeVisible();
  const href = decodeURIComponent((await chat.getAttribute("href"))!);
  expect(href).toContain("https://wa.me/595994898076?text=");
  expect(href).toContain("recuperar la contraseña");
});

/** Configuración → Tu acceso: elegir usuario y después ingresar con él. La contraseña solo se cambia por email. */
test("elegir usuario e ingresar con él", async ({ page, context, baseURL }) => {
  const b = await createBusiness("acceso");
  await useSession(context, b.owner, baseURL!);
  const username = `pw.${Date.now().toString(36)}`;

  await page.goto("/dashboard/configuracion");
  await page.getByLabel("Usuario", { exact: true }).fill(username.toUpperCase());
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText(`Listo: ya podés ingresar con “${username}”.`)).toBeVisible();
  await expect(page.getByRole("button", { name: "Cambiar contraseña" })).toHaveCount(0);

  // Sin sesión: un usuario que no existe da el mismo mensaje que una contraseña mal.
  await context.clearCookies();
  await page.goto("/login");
  const login = async (who: string, password: string) => {
    await page.getByLabel("Email o usuario").fill(who);
    await page.getByLabel("Contraseña", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Ingresar" }).click();
  };
  await login(username, "no-es-esta");
  await expect(page.getByText("Email/usuario o contraseña incorrectos.")).toBeVisible();
  await login("no.existe.este.usuario", PASSWORD);
  await expect(page.getByText("Email/usuario o contraseña incorrectos.")).toBeVisible();
  await login(username.toUpperCase(), PASSWORD);
  await page.waitForURL("**/dashboard");
});
