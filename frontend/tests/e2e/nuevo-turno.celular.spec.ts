import { expect, test } from "@playwright/test";
import { createBusiness, useSession } from "./support";

/** "Nuevo turno" en el celular: el panel entra en la pantalla y se puede bajar hasta el final del formulario. */
test("celular: el panel de nuevo turno entra en la pantalla y hace scroll", async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 568 }); // celular chico
  const b = await createBusiness("panel");
  await useSession(context, b.owner, baseURL!);

  for (const url of ["/dashboard", "/dashboard/agenda"]) {
    await page.goto(url);
    await page.getByRole("button", { name: /Nuevo turno/ }).first().click();
    const panel = page.getByRole("dialog");
    await expect(panel.getByText("Cliente, servicio, día y hora.")).toBeInViewport();

    // El panel no se sale por arriba (antes crecía con el formulario y se cortaba).
    await expect.poll(async () => (await panel.boundingBox())!.y).toBeGreaterThanOrEqual(0);
    expect((await panel.boundingBox())!.height).toBeLessThanOrEqual(568);

    // Se llega al final del formulario y los botones siguen a la vista.
    const nota = panel.getByPlaceholder(/Ej\.: Viene/);
    await nota.scrollIntoViewIfNeeded();
    await expect(nota).toBeInViewport();
    await expect(panel.getByRole("button", { name: /^Cargar (turno|igual)$/ })).toBeInViewport();

    // Los servicios no se salen de costado.
    const servicio = panel.getByRole("radio").first();
    const box = (await servicio.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    await page.keyboard.press("Escape");
  }
});
