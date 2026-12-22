"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormAlert } from "@/components/auth/form-alert";
import { PasswordInput } from "@/components/auth/password-input";
import { signUp, type ActionResult } from "@/lib/auth/actions";
import { EMAIL_TAKEN, signUpSchema } from "@/lib/auth/schemas";
import { suggestUsername } from "@/lib/auth/username";
import type { Billing } from "@/lib/plans";

/** plan y billing: lo que eligió en la landing (?plan=, ?pago=); se lleva hasta el onboarding. */
export function SignUpForm({ plan, billing }: { plan: string | null; billing: Billing }) {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: "", phone: "", email: "", username: "", password: "", confirmPassword: "" },
  });
  // El usuario se sugiere a partir del nombre hasta que la persona lo escriba ella misma.
  const [usernameTouched, setUsernameTouched] = useState(false);

  const onSubmit = handleSubmit((values) => {
    setResult(null);
    startTransition(async () => {
      const r = await signUp(values, plan, billing);
      if (r && !r.ok && r.field) setError(r.field, { message: r.error }, { shouldFocus: true });
      else if (r) setResult(r);
    });
  });

  // Si hubo que confirmar el email, mostramos solo el mensaje.
  if (result?.ok) return <FormAlert result={result} />;

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <FormAlert result={result} />

        <Field data-invalid={!!errors.fullName}>
          <FieldLabel htmlFor="fullName">Nombre y apellido</FieldLabel>
          <Input
            id="fullName"
            autoComplete="name"
            placeholder="María González"
            aria-invalid={!!errors.fullName}
            {...register("fullName", {
              onChange: (e) => {
                if (!usernameTouched) setValue("username", suggestUsername(e.target.value));
              },
            })}
          />
          <FieldError errors={[errors.fullName]} />
        </Field>

        <Field data-invalid={!!errors.phone}>
          <FieldLabel htmlFor="phone">
            Celular <span className="font-normal text-muted-foreground">(opcional)</span>
          </FieldLabel>
          <Input
            id="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="0981 123 456"
            aria-invalid={!!errors.phone}
            {...register("phone")}
          />
          <FieldError errors={[errors.phone]} />
        </Field>

        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="vos@ejemplo.com"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          {errors.email?.message === EMAIL_TAKEN ? (
            <p role="alert" className="text-sm text-destructive">
              {EMAIL_TAKEN}{" "}
              <Link href="/login" className="font-medium underline">
                Ingresá
              </Link>{" "}
              o{" "}
              <Link href="/recuperar" className="font-medium underline">
                recuperá tu contraseña
              </Link>
              .
            </p>
          ) : (
            <FieldError errors={[errors.email]} />
          )}
        </Field>

        <Field data-invalid={!!errors.username}>
          <FieldLabel htmlFor="username">
            Usuario <span className="font-normal text-muted-foreground">(opcional)</span>
          </FieldLabel>
          <Input
            id="username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="maria.gonzalez"
            aria-invalid={!!errors.username}
            {...register("username", { onChange: () => setUsernameTouched(true) })}
          />
          {errors.username ? (
            <FieldError errors={[errors.username]} />
          ) : (
            <FieldDescription>Para ingresar sin escribir el email.</FieldDescription>
          )}
        </Field>

        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="password">Contraseña</FieldLabel>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          {errors.password ? (
            <FieldError errors={[errors.password]} />
          ) : (
            <FieldDescription>Mínimo 8 caracteres.</FieldDescription>
          )}
        </Field>

        <Field data-invalid={!!errors.confirmPassword}>
          <FieldLabel htmlFor="confirmPassword">Repetí la contraseña</FieldLabel>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            {...register("confirmPassword")}
          />
          <FieldError errors={[errors.confirmPassword]} />
        </Field>

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          Crear cuenta
        </Button>
      </FieldGroup>
    </form>
  );
}
