import fs from "node:fs";
import ExcelJS from "exceljs";
import { expect, test } from "@playwright/test";
import { createBusiness, must, previousWeekday, signUp, sql, useSession } from "./support";

test("clientes: buscar sin tildes y ver la ficha con el cobro", async ({ page, context, baseURL }) => {
  const b = await createBusiness("clientes");
  const c = b.owner.client;
  const ana = must(await c.from("clients").insert({ business_id: b.businessId, full_name: "Ana Benítez", phone: "0981 111 222" }).select("id").single(), "ana");
  must(await c.from("clients").insert({ business_id: b.businessId, full_name: "Pedro Gómez", phone: "0982 333 444" }), "pedro");
  const id = must(
    await c.rpc("create_appointment", { p_member_id: b.memberId, p_client_id: ana.id, p_service_id: b.services.corte, p_date: previousWeekday(), p_time: "09:00" }),
    "turno",
  );
  must(await c.rpc("finish_appointment", { p_appointment_id: id, p_method: "cash", p_amount: 60000 }), "cobro");
  await useSession(context, b.owner, baseURL!);

  await page.goto("/dashboard/clientes");
  await page.getByLabel("Buscar cliente").fill("benitez");
  const rows = page.locator("ul.divide-y > li");
  await expect(rows).toHaveCount(1);
  await rows.first().click();
  const sheet = page.locator('[data-slot="sheet-content"]:visible');
  // Vista rápida: datos, nota y próximos (el historial está en la ficha completa).
  await expect(sheet.getByText("Ana Benítez").first()).toBeVisible();
  await expect(sheet.getByText("1 visita · última")).toBeVisible();
  await expect(sheet.getByRole("button", { name: /Nuevo turno para Ana/ })).toBeVisible();

  // "Para tener en cuenta": editable ahí mismo, sin ir al formulario completo.
  await sheet.getByRole("button", { name: /Agregar algo para tener en cuenta/ }).click();
  await sheet.getByLabel("Escribir para tener en cuenta").fill("Prefiere la tarde.");
  await sheet.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText("Guardado en “Para tener en cuenta”.")).toBeVisible();
  await expect(sheet.getByText("Prefiere la tarde.")).toBeVisible();
  expect(sql(`select notes from public.clients where id = '${ana.id}'`)).toContain("Prefiere la tarde.");

  // Última visita con "+ Anotar qué se hizo".
  const ultima = sheet.getByRole("region", { name: "Última visita" });
  await expect(ultima.getByText("Corte de cabello")).toBeVisible();
  await expect(ultima.getByRole("button", { name: "+ Anotar qué se hizo" })).toBeVisible();

  // Ficha completa: historial con el cobro, y la nota.
  await sheet.getByRole("button", { name: "Ver ficha completa" }).click();
  await page.waitForURL(`**/dashboard/clientes/ficha?id=${ana.id}`);
  await expect(page.getByRole("heading", { name: "Ana Benítez" })).toBeVisible();
  const historial = page.getByRole("region", { name: "Historial" });
  await expect(historial.getByText("Corte de cabello")).toBeVisible();
  await expect(historial.getByText("Cobrado ₲ 60.000 · Efectivo")).toBeVisible();
  await expect(page.getByRole("region", { name: "Para tener en cuenta" }).getByText("Prefiere la tarde.")).toBeVisible();

  // Nota de la visita desde el historial: se agrega y se edita en el lugar.
  await historial.getByRole("button", { name: "+ Anotar qué se hizo" }).click();
  await historial.getByLabel("Escribir qué se hizo").fill("Corte clásico, máquina 2.");
  await historial.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText("Nota de la visita guardada.")).toBeVisible();
  await expect(historial.getByText("Corte clásico, máquina 2.")).toBeVisible();
  expect(sql(`select visit_notes from public.appointments where id = '${id}'`)).toContain("Corte clásico, máquina 2.");

  // Una palabra larguísima sin espacios no se sale del historial.
  await historial.getByRole("button", { name: "Editar: Qué se hizo" }).click();
  await historial.getByLabel("Escribir qué se hizo").fill(`Corte ${"x".repeat(200)} listo.`);
  await historial.getByRole("button", { name: "Guardar", exact: true }).click();
  const larga = historial.getByText(/listo\.$/);
  await expect(larga).toBeVisible();
  const [box, area] = await Promise.all([larga.boundingBox(), historial.boundingBox()]);
  expect(box!.x + box!.width).toBeLessThanOrEqual(area!.x + area!.width);
  await page.getByRole("link", { name: "Clientes" }).first().click();
  await page.waitForURL(/\/dashboard\/clientes$/);
  await page.getByLabel("Buscar cliente").fill("benitez");

  // Desde la fila: WhatsApp y "Nuevo turno" (abre la ficha directo en el formulario).
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  const row = rows.first();
  await expect(row.getByRole("link", { name: "Escribir a Ana Benítez por WhatsApp" })).toHaveAttribute("href", /wa\.me\/595981111222/);
  await row.getByRole("button", { name: "Nuevo turno para Ana Benítez" }).click();
  await expect(sheet.getByRole("heading", { name: "Nuevo turno" })).toBeVisible();
  await expect(sheet.getByText("Para Ana Benítez.")).toBeVisible();
});

test("ingresos: el dueño ve el total de hoy; una profesional no ve los totales", async ({ page, context, baseURL }) => {
  const b = await createBusiness("ingresos");
  const c = b.owner.client;
  const ana = must(await c.from("clients").insert({ business_id: b.businessId, full_name: "Ana Benítez", phone: "0981 111 222" }).select("id").single(), "ana");
  const id = must(
    await c.rpc("create_appointment", { p_member_id: b.memberId, p_client_id: ana.id, p_service_id: b.services.barba, p_date: previousWeekday(), p_time: "10:00" }),
    "turno",
  );
  must(await c.rpc("finish_appointment", { p_appointment_id: id, p_method: "transfer", p_amount: 40000 }), "cobro");
  await useSession(context, b.owner, baseURL!);

  // El cobro se registró hoy → cuenta en "Hoy"
  await page.goto("/dashboard/ingresos?periodo=hoy");
  await expect(page.getByText("₲ 40.000").first()).toBeVisible();
  await expect(page.getByText("Transferencia o tarjeta").first()).toBeVisible();

  // Descargar Excel: el turno va por su fecha (no por la del cobro), así que se elige ese día.
  const dia = previousWeekday();
  await page.goto(`/dashboard/ingresos?periodo=rango&desde=${dia}&hasta=${dia}`);
  const descargar = async (formato: "Excel" | "PDF") => {
    await page.getByRole("button", { name: "Descargar" }).click();
    const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("menuitem", { name: formato }).click()]);
    return d;
  };
  const descarga = await descargar("Excel");
  expect(descarga.suggestedFilename()).toBe(`turnos-${dia}.xlsx`);
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.readFile(await descarga.path());
  const fila = libro.worksheets[0].getRow(5);
  expect([3, 4, 5, 6, 7, 8].map((n) => fila.getCell(n).value)).toEqual([
    "Ana Benítez", expect.any(String), "Finalizado", expect.any(Number), 40000, "Transferencia o tarjeta",
  ]);

  const pdf = await descargar("PDF");
  expect(pdf.suggestedFilename()).toBe(`turnos-${dia}.pdf`);
  const contenido = fs.readFileSync(await pdf.path(), "latin1");
  expect(contenido.startsWith("%PDF-")).toBe(true);
  expect(contenido).toContain("(Ana Benítez)");

  // Profesional (empleada)
  const staff = await signUp("staff", "Lucía Staff");
  sql(`insert into public.business_members (business_id, user_id, role, display_name) values ('${b.businessId}', '${staff.userId}', 'staff', 'Lucía');`);
  await useSession(context, staff, baseURL!);
  await page.goto("/dashboard/ingresos");
  await expect(page.getByText("Los ingresos los ve el dueño o un administrador")).toBeVisible();
  await expect(page.getByRole("button", { name: "Descargar" })).toHaveCount(0);
  // Tampoco entrando directo a la dirección del archivo.
  await page.goto("/dashboard/ingresos/descargar?periodo=mes");
  await expect(page).toHaveURL(/\/dashboard\/ingresos$/);
});
