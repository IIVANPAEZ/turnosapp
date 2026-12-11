import { expect, test } from "@playwright/test";
import { createBusiness, e2eEmail, PASSWORD, useSession } from "./support";

test("registro → alta del negocio → panel con Primeros pasos", async ({ page }) => {
  await page.goto("/registro");
  await page.getByLabel("Nombre y apellido").fill("Laura Giménez");
  await page.getByLabel("Email").fill(e2eEmail("registro"));
  await page.getByLabel("Contraseña", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Repetí la contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await page.waitForURL("**/onboarding");
  await page.getByLabel("Nombre del negocio").fill("Estudio Laura");
  await page.getByLabel("Dirección de tu página").fill(`pw-estudio-${Date.now()}`);
  await page.getByText("Belleza y estética").click();
  await expect(page.getByText("Disponible", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Crear mi negocio" }).click();

  await page.waitForURL("**/dashboard");
  await expect(page.getByText("Primeros pasos")).toBeVisible();
  await expect(page.getByText("Estudio Laura").first()).toBeVisible();
});

test("sin sesión, el panel manda al login", async ({ page }) => {
  await page.goto("/dashboard/agenda");
  await page.waitForURL("**/login**");
  await expect(page.getByRole("button", { name: /Ingresar|Entrar/ })).toBeVisible();
});

/** Con la sesión abierta: "Ingresar" va al panel, pero "Crear cuenta" avisa y ofrece cerrar la sesión (no manda al panel). */
test("crear cuenta con una sesión abierta avisa en vez de mandar al panel", async ({ page, context, baseURL }) => {
  const b = await createBusiness("sesion");
  await useSession(context, b.owner, baseURL!);

  await page.goto("/login");
  await page.waitForURL("**/dashboard");

  await page.goto("/registro");
  await expect(page.getByRole("heading", { name: "Ya tenés una cuenta abierta" })).toBeVisible();
  await expect(page).toHaveURL(/\/registro$/);
  await expect(page.getByLabel("Email")).toHaveCount(0);

  await page.getByRole("button", { name: "Cerrar sesión y crear otra cuenta" }).click();
  await expect(page.getByRole("heading", { name: "Creá tu cuenta" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();

  // Ya sin sesión: el panel pide ingresar.
  await page.goto("/dashboard");
  await page.waitForURL(/\/login/);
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
