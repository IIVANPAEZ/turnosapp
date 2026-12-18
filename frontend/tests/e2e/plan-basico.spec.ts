import { expect, test } from "@playwright/test";
import { addDays, anonClient, createBusiness, must, sql, todayPY, useSession, type Business } from "./support";

/** Reserva online en el primer horario libre desde `from` (hasta 10 días). Devuelve el error de la base, si hay. */
async function tryBookOnline(b: Business, from: string, name: string, phone: string) {
  const anon = anonClient();
  const slots = must(
    await anon.rpc("public_availability", { p_slug: b.slug, p_service_id: b.services.barba, p_from: from, p_days: 10 }),
    "horarios",
  );
  const first = slots[0];
  if (!first) throw new Error("No hay horarios libres");
  const { error } = await anon.rpc("book_appointment", {
    p_slug: b.slug,
    p_service_id: b.services.barba,
    p_date: first.day,
    p_time: first.slot.slice(0, 5),
    p_name: name,
    p_phone: phone,
  });
  return error?.message ?? null;
}

test.describe("plan Básico", () => {
  test("sin cobros ni ingresos: finalizar solo termina el turno", async ({ page, context, baseURL }) => {
    const b = await createBusiness("basico", "basico");
    expect(await tryBookOnline(b, addDays(todayPY(), 3), "Lucia Basico", "0985 777 111")).toBeNull();

    await useSession(context, b.owner, baseURL!);
    await page.goto("/dashboard");
    // Atender ahora y finalizar: no pregunta cómo pagó.
    await page.getByRole("link", { name: /Lucia Basico/ }).filter({ hasText: "Lucia Basico" }).click();
    await page.waitForURL(/turno=/);
    await page.getByRole("dialog").getByRole("button", { name: "Atender ahora" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Sí, atender ahora" }).click();
    await page.waitForURL(/\/dashboard$/);
    await page.getByRole("tabpanel").getByRole("button", { name: "Finalizar cita" }).click();
    await expect(page.getByRole("tab", { name: /Atendidos 1/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Finalizar sin cobrar" })).toHaveCount(0);

    const appt = must(
      await b.owner.client.from("appointments").select("id, status, client_id").eq("business_id", b.businessId).is("rescheduled_to", null).single(),
      "turno",
    );
    expect(appt.status).toBe("completed");
    // La base no deja registrar cobros en el Básico.
    const { error } = await b.owner.client.rpc("record_payment", { p_appointment_id: appt.id, p_amount: 40000, p_method: "cash" });
    expect(error?.message).toBe("plan_basic");

    // Ingresos: aviso del plan Profesional en lugar de los números.
    await page.goto("/dashboard/ingresos");
    await expect(page.getByRole("heading", { name: "Ingresos es del plan Profesional" })).toBeVisible();

    // Configuración: plan Básico y recordatorio con el texto de TurnoPy (no editable).
    await page.goto("/dashboard/configuracion");
    await expect(page.getByText("Plan actual")).toBeVisible();
    await expect(page.getByText("Básico", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Mensaje: Recordatorio")).toBeDisabled();

    // Clientes: solo la tabla. La ficha es del Profesional: tocar la fila muestra el aviso.
    await page.goto("/dashboard/clientes");
    await page.getByRole("button", { name: /^Lucia Basico/ }).click();
    await expect(page.getByText(/La ficha del cliente.*es del plan Profesional/)).toBeVisible();
    await expect(page.locator('[data-slot="sheet-content"]')).toHaveCount(0);
    await expect(page.getByText("Visitas", { exact: true })).toHaveCount(0);

    // Editar desde la fila: solo el formulario, y al guardar se cierra.
    await page.getByRole("button", { name: "Editar Lucia Basico" }).click();
    const sheet = page.locator('[data-slot="sheet-content"]:visible');
    await sheet.getByLabel("Nombre y apellido").fill("Lucia Basico Editada");
    await sheet.getByRole("button", { name: /Guardar/ }).click();
    await expect(sheet).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Lucia Basico Editada/ })).toBeVisible();

    // Nuevo turno desde la fila: abre el formulario y "Cancelar" cierra (no hay ficha a la que volver).
    await page.getByRole("button", { name: "Nuevo turno para Lucia Basico Editada" }).click();
    await expect(sheet.getByText("Para Lucia Basico Editada.")).toBeVisible();

    // Con ?cliente= (link viejo) o la ficha completa: no abre, muestra el aviso.
    await page.goto(`/dashboard/clientes/ficha?id=${appt.client_id}`);
    await expect(page).toHaveURL(/\/dashboard\/clientes\?cliente=/);
    await expect(page.getByText(/La ficha del cliente.*es del plan Profesional/)).toBeVisible();
    await expect(page.locator('[data-slot="sheet-content"]')).toHaveCount(0);
  });

  test("hasta 150 turnos por mes: después se pausan las reservas online", async () => {
    const b = await createBusiness("limite", "basico");
    const client = must(
      await b.owner.client.from("clients").insert({ business_id: b.businessId, full_name: "Muchos Turnos", phone: "0985 888 222" }).select("id").single(),
      "cliente",
    );
    // El mes que viene: 150 turnos cargados a mano (de 5 minutos, el día 10).
    const t = todayPY();
    const next = new Date(Date.UTC(Number(t.slice(0, 4)), Number(t.slice(5, 7)), 1));
    const month = next.toISOString().slice(0, 7);
    const day = `timestamp '${month}-10 00:00' at time zone 'America/Asuncion'`;
    sql(
      `insert into public.appointments (business_id, member_id, client_id, service_id, starts_at, ends_at, status, service_name, price, price_type, source) ` +
        `select '${b.businessId}', '${b.memberId}', '${client.id}', '${b.services.barba}', s, s + interval '5 minutes', 'confirmed', 'Barba', 40000, 'fixed', 'manual' ` +
        `from generate_series(${day}, ${day} + interval '745 minutes', interval '5 minutes') s`,
    );

    // Ese mes ya no se puede reservar online; este mes sí.
    expect(await tryBookOnline(b, `${month}-15`, "Online Tarde", "0985 888 333")).toBe("monthly_limit");
    expect(await tryBookOnline(b, addDays(t, 1), "Online Ya", "0985 888 444")).toBeNull();
  });
});
