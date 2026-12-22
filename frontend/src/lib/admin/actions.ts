"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { Plan } from "@/lib/plans";

/**
 * Acciones de la pantalla /admin. Quién puede usarlas lo decide la base de datos
 * (private.platform_admins): para cualquier otro usuario las funciones devuelven 42501.
 */

export type AdminResult = { ok: true } | { ok: false; error: string };

function failure(error: { code?: string; message: string }, what: string): AdminResult {
  if (error.code === "42501") return { ok: false, error: "No tenés permiso para administrar TurnoPy." };
  if (error.message.includes("not_eligible")) {
    return { ok: false, error: "Ya no corresponde cobrar la diferencia: confirmá el mes completo." };
  }
  if (error.message.includes("no_expiry")) return { ok: false, error: "Este negocio no tiene vencimiento." };
  console.error(`[admin] ${what}:`, error.code, error.message);
  return { ok: false, error: "No se pudo guardar. Probá de nuevo." };
}

/** Confirmar un pago: "mes" (1 mes), "anual" (12 meses) o "diferencia" (Básico → Profesional, mantiene el vencimiento). */
export async function confirmPayment(businessId: string, mode: "mes" | "anual" | "diferencia"): Promise<AdminResult> {
  if (!(await getCurrentUser())) redirect("/login?next=/admin");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_confirm_payment", { p_business_id: businessId, p_mode: mode });
  if (error) return failure(error, "confirmar pago");
  revalidatePath("/admin");
  return { ok: true };
}

/** Sumar días de acceso (prueba o plan). */
export async function extendAccess(businessId: string, days: number): Promise<AdminResult> {
  if (!(await getCurrentUser())) redirect("/login?next=/admin");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_extend_access", { p_business_id: businessId, p_days: days });
  if (error) return failure(error, "extender acceso");
  revalidatePath("/admin");
  return { ok: true };
}

/** Deshacer un pago confirmado por error (solo el último de cada negocio). */
export async function undoPayment(paymentId: string): Promise<AdminResult> {
  if (!(await getCurrentUser())) redirect("/login?next=/admin");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_undo_payment", { p_payment_id: paymentId });
  if (error) {
    if (error.message.includes("not_last")) {
      return { ok: false, error: "Solo se puede deshacer el último pago de cada negocio." };
    }
    if (error.message.includes("not_undoable")) return { ok: false, error: "Este pago ya no se puede deshacer." };
    return failure(error, "deshacer pago");
  }
  revalidatePath("/admin");
  return { ok: true };
}

/** Borrar el pedido de plan de un negocio que nunca pagó. */
export async function cancelRequest(businessId: string): Promise<AdminResult> {
  if (!(await getCurrentUser())) redirect("/login?next=/admin");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_cancel_request", { p_business_id: businessId });
  if (error) return failure(error, "cancelar pedido");
  revalidatePath("/admin");
  return { ok: true };
}

const PLANS: readonly Plan[] = ["basico", "profesional", "empresa"];

/**
 * Cambiar plan y vencimiento a mano (sin anotar un pago).
 * until: "2027-01-18" (vence al terminar ese día, hora de Paraguay) o null = sin vencimiento.
 */
export async function updateBusiness(businessId: string, plan: Plan, until: string | null): Promise<AdminResult> {
  if (!(await getCurrentUser())) redirect("/login?next=/admin");
  if (!PLANS.includes(plan)) return { ok: false, error: "Elegí un plan." };
  if (until !== null && !/^\d{4}-\d{2}-\d{2}$/.test(until)) return { ok: false, error: "Elegí una fecha de vencimiento." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_business", {
    p_business_id: businessId,
    p_plan: plan,
    // Paraguay no cambia la hora desde 2024: siempre UTC-3. null = sin vencimiento (el tipo generado no lo refleja).
    p_access_until: (until ? `${until}T23:59:59-03:00` : null) as string,
  });
  if (error) return failure(error, "editar negocio");
  revalidatePath("/admin");
  return { ok: true };
}
