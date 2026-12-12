"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { authErrorMessage } from "./errors";
import { SIGNUP_OPEN } from "@/lib/config";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { USERNAME_RE, usernameSchema } from "./username";
import { getCurrentUser } from "./dal";
import { safeNext } from "./redirect";
import {
  forgotPasswordSchema,
  loginSchema,
  signUpSchema,
  updatePasswordSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type SignUpInput,
  type UpdatePasswordInput,
} from "./schemas";

/** Resultado de una acción cuando no termina en redirect. */
export type ActionResult = { ok: true; message: string } | { ok: false; error: string; field?: "username" };

const INVALID_DATA: ActionResult = { ok: false, error: "Revisá los datos del formulario." };

/** URL base del sitio (http://localhost:3000 en desarrollo), para los links de los emails. */
async function getOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

/**
 * Email de la cuenta con ese usuario (con la clave secreta, solo en el servidor), o null.
 * Si no existe, se responde igual que con una contraseña incorrecta: no se revela qué usuarios hay.
 */
async function emailForUsername(username: string): Promise<string | null> {
  if (!USERNAME_RE.test(username)) return null;
  const admin = createAdminClient();
  if (!admin) {
    console.error("[auth] Falta SUPABASE_SECRET_KEY: no se puede ingresar con usuario.");
    return null;
  }
  const { data: profile } = await admin.from("profiles").select("id").eq("username", username).maybeSingle();
  if (!profile) return null;
  const { data, error } = await admin.auth.admin.getUserById(profile.id);
  if (error) console.error("[auth] getUserById:", error.code, error.message);
  return data.user?.email ?? null;
}

export async function signIn(input: LoginInput, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return INVALID_DATA;

  const { login, password } = parsed.data;
  // Con "@" es un email; si no, un nombre de usuario: el servidor busca su email.
  const email = login.includes("@") ? login : await emailForUsername(login);
  if (!email) return { ok: false, error: authErrorMessage({ code: "invalid_credentials", message: "" }) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: authErrorMessage(error) };

  revalidatePath("/", "layout");
  redirect(safeNext(next));
}

export async function signUp(input: SignUpInput): Promise<ActionResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return INVALID_DATA;
  // Las cuentas las crea TurnoPy por ahora (ver SIGNUP_OPEN): el formulario no está a la vista.
  if (!SIGNUP_OPEN) return { ok: false, error: "Por ahora las cuentas se piden por WhatsApp." };
  const { email, password, fullName, phone, username } = parsed.data;

  const supabase = await createClient();
  if (username) {
    const { data: free } = await supabase.rpc("is_username_available", { p_username: username });
    if (free === false) return { ok: false, field: "username", error: "Ese usuario ya está tomado. Probá con otro." };
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // El trigger private.handle_new_user copia estos datos a public.profiles.
      data: { full_name: fullName, phone: phone || null, username: username || null },
      emailRedirectTo: `${await getOrigin()}/auth/confirm?next=/onboarding`,
    },
  });
  if (error) return { ok: false, error: authErrorMessage(error) };

  // Con la confirmación de email apagada, Supabase ya devuelve la sesión.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/onboarding");
  }

  return {
    ok: true,
    message: `Te enviamos un email a ${email}. Abrí el link para confirmar tu cuenta.`,
  };
}

export async function requestPasswordReset(input: ForgotPasswordInput): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return INVALID_DATA;

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await getOrigin()}/auth/confirm?next=/actualizar-clave`,
  });

  // Solo mostramos errores de límite de envíos; el resto se oculta para no
  // revelar si el email tiene cuenta.
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { ok: false, error: authErrorMessage(error) };
  }
  if (error) console.error("[auth] resetPasswordForEmail:", error.code, error.message);

  return {
    ok: true,
    message: "Si ese email tiene una cuenta, te va a llegar un link para crear una contraseña nueva.",
  };
}

export async function updatePassword(input: UpdatePasswordInput): Promise<ActionResult> {
  const parsed = updatePasswordSchema.safeParse(input);
  if (!parsed.success) return INVALID_DATA;

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) {
    return { ok: false, error: "El link venció. Pedí uno nuevo desde “Olvidé mi contraseña”." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, error: authErrorMessage(error) };

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/** "Crear cuenta" con una sesión abierta: cierra la sesión y vuelve al registro. */
export async function signOutToSignUp() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/registro");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

/** Configuración → Tu usuario para ingresar (vacío = sin usuario: se ingresa con el email). */
export async function updateUsername(value: string): Promise<ActionResult> {
  const parsed = z.union([z.literal(""), usernameSchema]).safeParse(value.trim());
  if (!parsed.success) return { ok: false, field: "username", error: parsed.error.issues[0]?.message ?? "Revisá el usuario." };
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/configuracion");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ username: parsed.data || null })
    .eq("id", user.id)
    .select("id");
  if (error) {
    if (error.code === "23505") return { ok: false, field: "username", error: "Ese usuario ya está tomado. Probá con otro." };
    console.error("[auth] update username:", error.code, error.message);
    return { ok: false, error: "No pudimos guardar el usuario. Probá de nuevo." };
  }
  if (!data?.length) return { ok: false, error: "No pudimos guardar el usuario. Probá de nuevo." };
  revalidatePath("/dashboard/configuracion");
  return {
    ok: true,
    message: parsed.data ? `Listo: ya podés ingresar con “${parsed.data}”.` : "Listo: ingresás con tu email.",
  };
}

const changePasswordSchema = z
  .object({ current: z.string().min(1), password: z.string().min(8).max(72), confirm: z.string() })
  .refine((d) => d.password === d.confirm);

/** Configuración → Tu acceso: cambiar la contraseña (por ejemplo, la provisoria que le pasó TurnoPy). */
export async function changePassword(input: { current: string; password: string; confirm: string }): Promise<ActionResult> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return INVALID_DATA;
  const user = await getCurrentUser();
  if (!user?.email) redirect("/login?next=/dashboard/configuracion");

  // La actual se comprueba con un cliente aparte (sin tocar la sesión de este navegador).
  const check = createPublicClient();
  const { error: wrong } = await check.auth.signInWithPassword({ email: user.email, password: parsed.data.current });
  if (wrong) {
    return wrong.code === "invalid_credentials"
      ? { ok: false, error: "La contraseña actual no es correcta." }
      : { ok: false, error: authErrorMessage(wrong) };
  }
  await check.auth.signOut({ scope: "local" });

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, error: authErrorMessage(error) };
  return { ok: true, message: "Listo: tu contraseña nueva ya funciona." };
}
