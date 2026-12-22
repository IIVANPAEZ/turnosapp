"use server";

import { revalidatePath } from "next/cache";
import { parseSocialUser, type SocialKey } from "./socials";
import { redirect } from "next/navigation";
import {
  billingPer,
  formatGs,
  monthsLabel,
  parseBilling,
  parsePaidPlan,
  paymentQuote,
  PLAN_LABELS,
  planFeatures,
  TRIAL_DAYS,
  type Billing,
  type PaidPlan,
} from "@/lib/plans";
import { notifyAdmin } from "@/lib/admin/notify";
import { PUBLIC_SITE_DOMAIN } from "@/lib/config";
import { getCurrentBusiness, getCurrentProfile, getCurrentUser, requireAccess } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { updateMemberSchema, type UpdateMemberInput } from "./members";
import {
  businessSettingsSchema,
  onboardingSchema,
  type BusinessSettingsInput,
  type OnboardingInput,
} from "./schemas";
import { slugProblem } from "./slug";
import { DEFAULT_TEMPLATES, type MessageKind } from "@/lib/whatsapp";

export type SlugAvailability =
  | { status: "available" }
  | { status: "taken" }
  | { status: "invalid"; message: string };

/** ¿Está libre esta dirección pública? Lo usa el formulario mientras escribís. */
export async function checkSlugAvailability(slug: string): Promise<SlugAvailability> {
  const problem = slugProblem(slug);
  if (problem) return { status: "invalid", message: problem };

  if (!(await getCurrentUser())) return { status: "invalid", message: "Tu sesión venció." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_slug_available", { p_slug: slug });
  if (error) {
    console.error("[onboarding] is_slug_available:", error.code, error.message);
    return { status: "invalid", message: "No pudimos verificar la dirección. Probá de nuevo." };
  }
  return data ? { status: "available" } : { status: "taken" };
}

export type CreateBusinessResult = {
  ok: false;
  error: string;
  /** Campo al que corresponde el error, para marcarlo en el formulario. */
  field?: keyof OnboardingInput;
};

/**
 * Crea el negocio y deja al usuario actual como dueño (arranca con los 14 días de prueba).
 * Después: si eligió la prueba en la landing, al panel; si no, a "Elegí tu plan" (con el plan pago marcado).
 */
export async function createBusiness(
  input: OnboardingInput,
  chosenPlan?: string | null,
  chosenBilling?: string | null,
): Promise<CreateBusinessResult> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revisá los datos del formulario." };
  const { name, slug, category, whatsapp, city, ownerName } = parsed.data;

  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/onboarding");

  const supabase = await createClient();
  // Primero el nombre de la persona: create_business lo usa como nombre visible en la agenda.
  if (ownerName && ownerName.length >= 2) {
    const { error: nameError } = await supabase.from("profiles").update({ full_name: ownerName }).eq("id", user.id);
    if (nameError) console.error("[onboarding] nombre:", nameError.code, nameError.message);
  }
  const { error } = await supabase.rpc("create_business", {
    p_name: name,
    p_slug: slug,
    p_category: category,
    // Por ahora el WhatsApp es también el teléfono de contacto del negocio.
    p_phone: whatsapp || undefined,
    p_whatsapp: whatsapp || undefined,
    p_city: city || undefined,
  });

  if (error) {
    // Códigos definidos en public.create_business (ver migración init_core).
    if (error.code === "23505") {
      return { ok: false, field: "slug", error: "Esa dirección ya está tomada, elegí otra." };
    }
    if (error.code === "P0001" && error.message.includes("already_has_business")) {
      redirect("/dashboard");
    }
    if (error.code === "23514") {
      return { ok: false, error: "Algún dato no es válido. Revisá el formulario." };
    }
    console.error("[onboarding] create_business:", error.code, error.message);
    return { ok: false, error: "No pudimos crear tu negocio. Probá de nuevo en unos minutos." };
  }

  const paid = parsePaidPlan(chosenPlan);
  const profile = ownerName ? null : await getCurrentProfile();
  notifyAdmin(
    `Nuevo negocio: ${name}`,
    [
      ["Negocio", name],
      ["Dirección", `${PUBLIC_SITE_DOMAIN}/${slug}`],
      ["Dueño", ownerName || profile?.fullName],
      ["Email", user.email],
      ["WhatsApp", whatsapp],
      ["Ciudad", city],
      [
        "Eligió",
        paid
          ? `Plan ${PLAN_LABELS[paid]}, pago ${parseBilling(chosenBilling)} (va a pagar)`
          : `Prueba gratis de ${TRIAL_DAYS} días`,
      ],
    ],
    user.email,
  );

  revalidatePath("/", "layout");
  if (chosenPlan === "prueba") redirect("/dashboard");
  const annual = paid && parseBilling(chosenBilling) === "anual" ? "&pago=anual" : "";
  redirect(paid ? `/plan?bienvenida=1&plan=${paid}${annual}` : "/plan?bienvenida=1");
}

export type UpdateMemberResult = { ok: true; message: string } | { ok: false; error: string };

/**
 * Edita nombre visible y color de agenda de un profesional.
 * RLS permite editarse a uno mismo, o a cualquiera del negocio si sos dueño/admin;
 * los permisos por columna impiden tocar rol, negocio o usuario.
 */
export async function updateMember(input: UpdateMemberInput): Promise<UpdateMemberResult> {
  const parsed = updateMemberSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revisá los datos del formulario." };
  const { memberId, displayName, color } = parsed.data;

  if (!(await getCurrentUser())) redirect("/login?next=/dashboard/profesionales");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("business_members")
    .update({ display_name: displayName, color })
    .eq("id", memberId)
    .select("id");

  if (error) {
    console.error("[profesionales] update:", error.code, error.message);
    return { ok: false, error: "No pudimos guardar los cambios. Probá de nuevo." };
  }
  // Si RLS no permite la edición, no hay error: simplemente se modifican 0 filas.
  if (!data?.length) return { ok: false, error: "No tenés permiso para editar a este profesional." };

  // Refresca el panel completo (el header muestra nombre y color).
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Cambios guardados." };
}

export type UpdateBusinessResult =
  | { ok: true; message: string }
  | { ok: false; error: string; field?: keyof BusinessSettingsInput };

/** Guarda los datos del negocio actual (pantalla de Configuración). Solo dueño/admin. */
export async function updateBusiness(input: BusinessSettingsInput): Promise<UpdateBusinessResult> {
  const parsed = businessSettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revisá los datos del formulario." };
  const { name, slug, category, description, whatsapp, address, city, mapsUrl } = parsed.data;
  const social = (key: SocialKey) => parseSocialUser(key, parsed.data[key]) || null;
  const { bookingEnabled, bookingMinNotice, bookingMaxDays, bookingAutoConfirm, clientChangeMinHours } = parsed.data;
  // Un mensaje vacío o igual al de TurnoPy no se guarda: así, si TurnoPy mejora el texto, le llega.
  const custom = (kind: MessageKind) => {
    const text = parsed.data.messages[kind].trim();
    return text && text !== DEFAULT_TEMPLATES[kind] ? text : null;
  };

  const current = await getCurrentBusiness();
  if (!current) redirect("/login?next=/dashboard/configuracion");
  requireAccess(current);
  if (current.member.role !== "owner" && current.member.role !== "admin") {
    return { ok: false, error: "Solo el dueño o un administrador pueden cambiar estos datos." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("businesses")
    .update({
      name,
      slug,
      category,
      description: description || null,
      // Por ahora el WhatsApp es también el teléfono de contacto del negocio.
      whatsapp: whatsapp || null,
      phone: whatsapp || null,
      address: address || null,
      maps_url: mapsUrl || null,
      city: city || null,
      instagram: social("instagram"),
      tiktok: social("tiktok"),
      facebook: social("facebook"),
      booking_enabled: bookingEnabled,
      booking_min_notice_minutes: bookingMinNotice,
      booking_max_days: bookingMaxDays,
      booking_auto_confirm: bookingAutoConfirm,
      client_change_min_hours: clientChangeMinHours,
      // Solo el recordatorio se personaliza, y solo en Profesional/Empresa. En el Básico no se toca
      // (si antes tenía uno propio, vuelve a usarse al pasar a Profesional).
      ...(planFeatures(current.business.plan).customMessages ? { message_reminder: custom("reminder") } : {}),
      message_confirmation: null,
      message_rescheduled: null,
      message_cancelled: null,
    })
    .eq("id", current.business.id)
    .select("id");

  if (error) {
    if (error.code === "23505") {
      return { ok: false, field: "slug", error: "Esa dirección ya está tomada, elegí otra." };
    }
    if (error.code === "23514") return { ok: false, error: "Algún dato no es válido. Revisá el formulario." };
    console.error("[configuracion] update:", error.code, error.message);
    return { ok: false, error: "No pudimos guardar los cambios. Probá de nuevo." };
  }
  if (!data?.length) return { ok: false, error: "No tenés permiso para editar este negocio." };

  // Refresca todo el panel (sidebar, inicio y esta pantalla).
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Cambios guardados." };
}

/**
 * Primeros pasos → "Compartí tu link de reservas": se marca la primera vez que
 * alguien del negocio copia o comparte el link. Si falla no molesta al usuario.
 */
export async function markBookingLinkShared(): Promise<void> {
  if (!(await getCurrentUser())) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_booking_link_shared");
  if (error) {
    console.error("[inicio] mark_booking_link_shared:", error.code, error.message);
    return;
  }
  revalidatePath("/dashboard");
}

/**
 * "Elegí tu plan" (después del alta o desde el aviso de la prueba).
 * Plan pago → queda pendiente hasta que TurnoPy confirme la transferencia y va a "Pagá tu plan".
 * Prueba (null) → cancela lo pendiente, si había, y vuelve al panel.
 * Con el acceso vencido también se puede pedir un plan (por eso no pasa por requireAccess).
 * billing: pago mensual o anual del plan pedido.
 */
export async function choosePlan(
  choice: PaidPlan | null,
  billingChoice: Billing = "mensual",
): Promise<{ ok: false; error: string }> {
  const plan = choice === null ? null : parsePaidPlan(choice);
  const billing = parseBilling(billingChoice);
  if (choice !== null && !plan) return { ok: false, error: "Elegí un plan válido." };

  const current = await getCurrentBusiness();
  if (!current) redirect("/login?next=/plan");
  if (!plan && current.business.access.expired) redirect("/plan");

  if (plan || current.business.requestedPlan) {
    const supabase = await createClient();
    // p_plan null = sin plan pendiente (la función lo acepta; el tipo generado no lo refleja).
    const { error } = await supabase.rpc("request_plan", { p_plan: plan as PaidPlan, p_billing: billing });
    if (error) {
      if (error.code === "42501") return { ok: false, error: "Solo el dueño o un administrador pueden elegir el plan." };
      console.error("[plan] request_plan:", error.code, error.message);
      return { ok: false, error: "No pudimos guardar tu elección. Probá de nuevo en unos minutos." };
    }
  }

  if (plan) {
    const { business } = current;
    const quote = paymentQuote(plan, billing, business);
    const user = await getCurrentUser();
    notifyAdmin(
      plan === business.plan && !business.access.isTrial
        ? `Renovación pendiente: ${business.name} (plan ${PLAN_LABELS[plan]})`
        : `Pago pendiente: ${business.name} eligió el plan ${PLAN_LABELS[plan]}`,
      [
        ["Negocio", business.name],
        ["Dirección", `${PUBLIC_SITE_DOMAIN}/${business.slug}`],
        ["Email", user?.email],
        ["Plan actual", PLAN_LABELS[business.plan]],
        ["Pidió", `${PLAN_LABELS[plan]}, pago ${billing}`],
        [
          "A cobrar",
          quote.kind === "diferencia"
            ? `${formatGs(quote.amount)} (diferencia${quote.months ? ` por ${monthsLabel(quote.months)}` : ""}, mantiene su vencimiento)`
            : quote.kind === "al-vencer"
              ? `${formatGs(quote.amount)} ${billingPer(quote.billing)} cuando venza su plan actual`
              : `${formatGs(quote.amount)} (${quote.kind === "anual" ? "año completo" : "mes completo"})`,
        ],
      ],
      user?.email ?? null,
    );
  }

  revalidatePath("/", "layout");
  redirect(plan ? "/plan/pago" : "/dashboard");
}
