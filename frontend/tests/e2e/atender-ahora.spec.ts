import { expect, test } from "@playwright/test";
import { addDays, anonClient, createBusiness, must, todayPY, useSession } from "./support";

/**
 * El paciente tiene turno otro día pero llegó hoy: desde la reserva online del Inicio se abre el turno
 * y "Atender ahora" lo pasa a ahora y lo inicia (el horario original queda libre).
 */
test("atender ahora: pasa el turno de otro día a ahora y lo inicia", async ({ page, context, baseURL }) => {
  const b = await createBusiness("ahora");
  const anon = anonClient();
  // Un día con horarios libres, a partir de dentro de 3 días.
  let day = addDays(todayPY(), 3);
  let slots: { slot: string }[] = [];
  for (let i = 0; i < 7 && !slots.length; i++, day = addDays(day, 1)) {
    slots = must(await anon.rpc("public_availability", { p_slug: b.slug, p_service_id: b.services.barba, p_from: day, p_days: 1 }), "h");
    if (slots.length) break;
  }
  must(
    await anon.rpc("book_appointment", {
      p_slug: b.slug,
      p_service_id: b.services.barba,
      p_date: day,
      p_time: slots[0].slot.slice(0, 5),
      p_name: "Carla Ahora",
      p_phone: "0985 333 444",
    }),
    "reserva",
  );

  await useSession(context, b.owner, baseURL!);
  await page.goto("/dashboard");
  // Tocar la reserva abre el turno en la agenda, con el detalle abierto.
  await page.getByRole("link", { name: /Carla Ahora/ }).filter({ hasText: "Carla Ahora" }).click();
  await page.waitForURL(/\/dashboard\/agenda\?.*turno=/);
  const panel = page.getByRole("dialog");
  await expect(panel.getByText("Detalle del turno")).toBeVisible();

  await panel.getByRole("button", { name: "Atender ahora" }).click();
  await expect(panel.getByText("¿Lo atendés ahora?")).toBeVisible();
  await panel.getByRole("button", { name: "Sí, atender ahora" }).click();

  // Queda iniciado hoy y el panel muestra el turno nuevo (en curso).
  await expect(page.getByText(/Turno pasado a ahora \(\d{2}:\d{2}\) e iniciado\./)).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Finalizar cita" })).toBeVisible();

  const rows = must(
    await b.owner.client
      .from("appointments")
      .select("status, starts_at, rescheduled_to")
      .eq("business_id", b.businessId)
      .order("created_at"),
    "turnos",
  );
  expect(rows).toHaveLength(2);
  expect(rows[0].rescheduled_to).not.toBeNull(); // el original quedó libre
  expect(rows[1].status).toBe("in_progress");
  const startedDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Asuncion" }).format(new Date(rows[1].starts_at));
  expect(startedDay).toBe(todayPY());
});
