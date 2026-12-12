import { expect, test } from "@playwright/test";
import { addDays, anonClient, createBusiness, must, todayPY, useSession, type Business } from "./support";

/** Reserva online (por confirmar) en el primer horario libre a partir de dentro de `fromDays` días. */
async function bookOnline(b: Business, name: string, phone: string, fromDays: number) {
  const anon = anonClient();
  let day = addDays(todayPY(), fromDays);
  for (let i = 0; i < 10; i++, day = addDays(day, 1)) {
    const slots = must(
      await anon.rpc("public_availability", { p_slug: b.slug, p_service_id: b.services.barba, p_from: day, p_days: 1 }),
      "horarios",
    );
    if (!slots.length) continue;
    const time = slots[0].slot.slice(0, 5);
    must(
      await anon.rpc("book_appointment", {
        p_slug: b.slug,
        p_service_id: b.services.barba,
        p_date: day,
        p_time: time,
        p_name: name,
        p_phone: phone,
      }),
      "reserva",
    );
    return;
  }
  throw new Error("No hay horarios libres");
}

/**
 * El paciente tiene turno otro día pero llegó hoy: desde la reserva online del Inicio se abre el turno
 * y "Atender ahora" lo pasa a ahora, lo inicia y vuelve al Inicio. Después de finalizarlo (antes de la
 * hora de fin), se puede atender a otro paciente ahora mismo: el turno finalizado ya no ocupa ese rato.
 */
test("atender ahora: pasa el turno a ahora, lo inicia y, al finalizar, libera el horario", async ({
  page,
  context,
  baseURL,
}) => {
  // Espera hasta un minuto para que cambie el minuto: más margen que los 60 s de siempre.
  test.setTimeout(150_000);
  const b = await createBusiness("ahora");
  await bookOnline(b, "Carla Ahora", "0985 333 444", 3);
  await bookOnline(b, "Diego Despues", "0985 555 666", 4);

  await useSession(context, b.owner, baseURL!);

  const attend = async (name: string) => {
    await page.goto("/dashboard");
    // Tocar la reserva abre el turno en la agenda, con el detalle abierto.
    await page.getByRole("link", { name: new RegExp(name) }).filter({ hasText: name }).click();
    await page.waitForURL(/\/dashboard\/agenda\?.*turno=/);
    const panel = page.getByRole("dialog");
    await panel.getByRole("button", { name: "Atender ahora" }).click();
    await expect(panel.getByText("¿Lo atendés ahora?")).toBeVisible();
    await panel.getByRole("button", { name: "Sí, atender ahora" }).click();
    // Vuelve al Inicio, sin el panel abierto, con el turno en curso.
    await page.waitForURL(/\/dashboard$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("tab", { name: /En curso/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel").getByText(name)).toBeVisible();
  };

  await attend("Carla Ahora");
  // Finalizar enseguida (antes de la hora de fin del turno).
  await page.getByRole("tabpanel").getByRole("button", { name: "Finalizar cita" }).click();
  await page.getByRole("button", { name: "Finalizar sin cobrar" }).click();
  await expect(page.getByRole("tab", { name: /Atendidos 1/ })).toBeVisible();

  // El segundo paciente se puede atender ahora: no "se pisa" con el finalizado.
  await page.waitForTimeout(61_000 - (Date.now() % 60_000)); // otro minuto (los turnos van por minuto)
  await attend("Diego Despues");

  const rows = must(
    await b.owner.client
      .from("appointments")
      .select("status, starts_at, rescheduled_to")
      .eq("business_id", b.businessId)
      .is("rescheduled_to", null)
      .order("starts_at"),
    "turnos",
  );
  expect(rows.map((r) => r.status)).toEqual(["completed", "in_progress"]);
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Asuncion" }).format(new Date(rows[1].starts_at));
  expect(day).toBe(todayPY());
});
