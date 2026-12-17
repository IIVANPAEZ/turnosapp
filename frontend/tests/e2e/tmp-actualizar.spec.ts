import { expect, test } from "@playwright/test";
import { createBusiness, useSession } from "./support";

test("tmp: guardar contraseña nueva redirige", async ({ page, context, baseURL }) => {
  const b = await createBusiness("tmpclave");
  await useSession(context, b.owner, baseURL!);
  await page.goto("/actualizar-clave");
  await page.getByLabel("Nueva contraseña").fill("OtraClave-2026");
  await page.getByLabel("Repetí la contraseña").fill("OtraClave-2026");
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await page.waitForTimeout(5000);
  console.log("URL FINAL:", page.url());
  console.log("ALERTAS:", await page.locator("[role=alert]").allInnerTexts());
});
