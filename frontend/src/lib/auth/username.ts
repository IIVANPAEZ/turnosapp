import { z } from "zod";

/** Usuario para ingresar: 3 a 30 caracteres, minúsculas, números, punto y guion bajo (igual que en la base). */
export const USERNAME_RE = /^[a-z0-9._]{3,30}$/;

export const usernameSchema = z
  .string()
  .trim()
  .transform((v) => v.toLowerCase())
  .pipe(
    z
      .string()
      .min(3, { error: "Usá al menos 3 caracteres" })
      .max(30, { error: "Máximo 30 caracteres" })
      .regex(/^[a-z0-9._]*$/, { error: "Solo letras sin tilde, números, punto y guion bajo" }),
  );

/** "María José González" → "maria.gonzalez" (sugerencia al crear la cuenta). */
export function suggestUsername(fullName: string): string {
  const words = fullName
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "";
  const base = words.length > 1 ? `${words[0]}.${words[words.length - 1]}` : words[0];
  return base.slice(0, 30);
}
