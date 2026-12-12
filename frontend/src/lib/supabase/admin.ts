import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { SUPABASE_URL } from "./env";

/**
 * Cliente con la clave secreta de Supabase (SUPABASE_SECRET_KEY, solo en el servidor: nunca NEXT_PUBLIC).
 * Saltea RLS: usarlo solo para lo que la app no puede hacer con la sesión del usuario
 * (hoy: buscar el email de un nombre de usuario para ingresar). null si la clave no está configurada.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) return null;
  return createClient<Database>(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
