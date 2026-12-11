import { expect, test } from "@playwright/test";
import { createBusiness, useSession } from "./support";

/** En la compu, "Nuevo turno" (y los demás paneles) se abren como ventana centrada, no desde la derecha. */
test("compu: nuevo turno se abre como ventana centrada y hace scroll por dentro", async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width: 1280, height: 600 }); // notebook con pantalla baja
  const b = await createBusiness("ventana");
  await useSession(context, b.owner, baseURL!);

  for (const url of ["/dashboard", "/dashboard/agenda"]) {
    await page.goto(url);
    await page.getByRole("button", { name: /Nuevo turno/ }).first().click();
    const panel = page.getByRole("dialog");
    await expect(panel.getByText("Cliente, servicio, día y hora.")).toBeInViewport();

    // Centrada: mismo margen a la izquierda y a la derecha, y dentro de la pantalla.
    await expect
      .poll(async () => {
        const box = (await panel.boundingBox())!;
        return Math.abs(box.x + box.width / 2 - 640);
      })
      .toBeLessThanOrEqual(2);
    const box = (await panel.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(600);

    const nota = panel.getByPlaceholder(/Ej\.: Viene/);
    await nota.scrollIntoViewIfNeeded();
    await expect(nota).toBeInViewport();
    await expect(panel.getByRole("button", { name: /^Cargar (turno|igual)$/ })).toBeInViewport();
    await page.keyboard.press("Escape");
  }
});
