import { expect, test } from "@playwright/test";
import { anonClient, createBusiness, must, nextWeekday, useSession } from "./support";

test("el panel se actualiza solo y avisa cuando entra una reserva online", async ({ page, context, baseURL }) => {
  const b = await createBusiness("envivo");
  await useSession(context, b.owner, baseURL!);
  await page.goto("/dashboard");
  await expect(page.getByText(/^(Buen día|Buenas tardes|Buenas noches), /)).toBeVisible();
  await expect(page.getByText(/reservas? online por confirmar/)).toHaveCount(0);
  // Dar tiempo a que se conecte el canal en vivo.
  await page.waitForTimeout(2_000);

  // Un cliente reserva desde la página pública (otra persona, sin sesión).
  const anon = anonClient();
  const day = nextWeekday();
  const slots = must(
    await anon.rpc("public_availability", { p_slug: b.slug, p_service_id: b.services.barba, p_from: day, p_days: 1 }),
    "horarios",
  );
  must(
    await anon.rpc("book_appointment", {
      p_slug: b.slug,
      p_service_id: b.services.barba,
      p_date: day,
      p_time: slots[0].slot,
      p_name: "Lucía En Vivo",
      p_phone: "0986 123 456",
    }),
    "reserva",
  );

  // Sin recargar: aparece el aviso y la reserva en Inicio.
  const notice = page.getByRole("status").filter({ hasText: "Nueva reserva online" });
  await expect(notice).toBeVisible({ timeout: 15_000 });
  await expect(notice).toContainText("Lucía En Vivo");
  await expect(page.getByText("Tenés 1 reserva online por confirmar")).toBeVisible({ timeout: 15_000 });
  await notice.getByRole("button", { name: "Cerrar aviso" }).click();
  await expect(notice).toHaveCount(0);
});
