"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateUsername } from "@/lib/auth/actions";

/**
 * Configuración → Tu acceso: usuario para ingresar sin escribir el email. Es de la persona, no del negocio.
 * La contraseña no se cambia acá: solo por email (/recuperar).
 */
export function UsernameForm({ username, email }: { username: string | null; email: string | null }) {
  const [value, setValue] = useState(username ?? "");
  const [saved, setSaved] = useState(username ?? "");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const dirty = value.trim().toLowerCase() !== saved;

  const save = () =>
    startTransition(async () => {
      setError(null);
      setMessage(null);
      const r = await updateUsername(value);
      if (!r.ok) return setError(r.error);
      const clean = value.trim().toLowerCase();
      setValue(clean);
      setSaved(clean);
      setMessage(r.message);
    });

  return (
    <section className="grid gap-4 border-t pt-8 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:gap-10">
      <div>
        <h3 className="font-medium">Tu acceso</h3>
        <p className="mt-1 text-sm text-muted-foreground">Cómo ingresás a TurnoPy. Es solo tuyo, no del negocio.</p>
      </div>
      <form
        className="flex flex-col gap-3 rounded-xl bg-card p-5 ring-1 ring-border"
        onSubmit={(e) => {
          e.preventDefault();
          if (dirty) save();
        }}
      >
        <div>
          <p className="text-xs text-muted-foreground">Email</p>
          <p className="text-sm">{email ?? "—"}</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="username" className="text-sm font-medium">
            Usuario
          </label>
          <div className="flex flex-wrap gap-2">
            <Input
              id="username"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setMessage(null);
                setError(null);
              }}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="ej.: maria.gonzalez"
              aria-invalid={!!error}
              className="max-w-xs flex-1"
            />
            <Button type="submit" variant="outline" disabled={!dirty || pending}>
              {pending && <Loader2 className="animate-spin" />} Guardar
            </Button>
          </div>
          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : message ? (
            <p className="flex items-center gap-1.5 text-sm text-success" aria-live="polite">
              <Check className="size-4" /> {message}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Para ingresar con el usuario en vez del email. Letras sin tilde, números, punto y guion bajo. Dejalo vacío
              para ingresar solo con el email.
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
