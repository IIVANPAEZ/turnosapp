import path from "node:path";
import fs from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { anonClient, createBusiness, must, sql, useSession } from "./support";

const ICON = path.join(__dirname, "../../public/icons/icon-192.png");
const WIDE = path.join(__dirname, "../../public/icons/icon-512.png");

/** Como una persona: toca "Subir…" y elige el archivo (reintenta si la página todavía no terminó de cargar). */
async function pick(page: Page, button: string, file: string) {
  await expect(async () => {
    const [chooser] = await Promise.all([page.waitForEvent("filechooser", { timeout: 1500 }), page.getByRole("button", { name: button }).click()]);
    await chooser.setFiles(file);
  }).toPass({ timeout: 15_000 });
}

test("logo y portada: se suben desde Configuración, se ven en la página de reservas y se quitan", async ({ page, context, baseURL }) => {
  const b = await createBusiness("media");
  await useSession(context, b.owner, baseURL!);

  await page.goto("/dashboard/configuracion");
  await pick(page, "Subir logo", ICON);
  await expect(page.getByText("El logo quedó guardado.")).toBeVisible();
  await pick(page, "Subir portada", WIDE);
  await expect(page.getByText("La portada quedó guardada.")).toBeVisible();

  const row = () => sql(`select logo_path, cover_path from public.businesses where id = '${b.businessId}'`);
  expect(row()).toMatch(new RegExp(`"logo_path":\\s*"${b.businessId}/logo-\\d+\\.(webp|jpg)"`));
  expect(row()).toMatch(new RegExp(`"cover_path":\\s*"${b.businessId}/cover-\\d+\\.(webp|jpg)"`));

  // Página de reservas: las dos imágenes, servidas desde Storage.
  await page.goto(`/${b.slug}`);
  const logo = page.getByRole("img", { name: /^Logo de / });
  const cover = page.getByRole("img", { name: /^Portada de / });
  await expect(logo).toBeVisible();
  await expect(cover).toBeVisible();
  const res = await page.request.get((await logo.getAttribute("src"))!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toMatch(/^image\/(webp|jpeg)$/);
  // Ya achicado en el navegador: 400×400 pesa poco.
  expect((await res.body()).length).toBeLessThan(200_000);

  // Quitar el logo: vuelve la inicial y el archivo se borra.
  await page.goto("/dashboard/configuracion");
  await page.getByRole("button", { name: "Quitar logo" }).click();
  await expect(page.getByText("El logo se quitó.")).toBeVisible();
  expect(row()).toMatch(/"logo_path":\s*null/);
  const files = must(await b.owner.client.storage.from("business-media").list(b.businessId), "archivos");
  expect(files.map((f) => f.name).filter((n) => n.startsWith("logo-"))).toEqual([]);
  await page.goto(`/${b.slug}`);
  await expect(page.getByRole("img", { name: /^Logo de / })).toHaveCount(0);
  await expect(page.getByRole("img", { name: /^Portada de / })).toBeVisible();
});

test("logo y portada: nadie puede subir ni apuntar a la carpeta de otro negocio", async () => {
  const [a, other] = await Promise.all([createBusiness("media-a"), createBusiness("media-b")]);
  const png = fs.readFileSync(ICON);
  const target = `${a.businessId}/logo-1.png`;

  // Otro negocio y alguien sin cuenta: la base no deja subir a la carpeta de "a".
  const fromOther = await other.owner.client.storage.from("business-media").upload(target, png, { contentType: "image/png" });
  expect(fromOther.error).not.toBeNull();
  const fromAnon = await anonClient().storage.from("business-media").upload(target, png, { contentType: "image/png" });
  expect(fromAnon.error).not.toBeNull();

  // El negocio tampoco puede apuntar su logo a la carpeta de otro.
  const { error } = await other.owner.client
    .from("businesses")
    .update({ logo_path: `${a.businessId}/logo-1.webp` })
    .eq("id", other.businessId);
  expect(error?.code).toBe("23514");
});
