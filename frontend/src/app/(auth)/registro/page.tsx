import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/dal";
import { signOutToSignUp } from "@/lib/auth/actions";
import { SignUpForm } from "./signup-form";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function SignUpPage() {
  // La sesión se lee en cada visita: va dentro de Suspense (cacheComponents).
  return (
    <Suspense fallback={<SignUp />}>
      <SignUpOrSession />
    </Suspense>
  );
}

/** Con una sesión abierta no se muestra el formulario: se avisa y se ofrece cerrarla (no se manda al panel). */
async function SignUpOrSession() {
  const user = await getCurrentUser();
  if (!user) return <SignUp />;

  return (
    <AuthCard
      title="Ya tenés una cuenta abierta"
      description={
        user.email
          ? `Ingresaste como ${user.email}. Para crear otra cuenta, primero cerrá esta sesión.`
          : "Para crear otra cuenta, primero cerrá esta sesión."
      }
    >
      <div className="flex flex-col gap-2">
        <form action={signOutToSignUp}>
          <Button type="submit" className="h-11 w-full text-[15px]">
            Cerrar sesión y crear otra cuenta
          </Button>
        </form>
        <Button render={<Link href="/dashboard" />} nativeButton={false} variant="outline" className="h-11 w-full text-[15px]">
          Ir a mi panel
        </Button>
      </div>
    </AuthCard>
  );
}

function SignUp() {
  return (
    <AuthCard
      title="Creá tu cuenta"
      description="En el siguiente paso configurás tu negocio."
      footer={
        <>
          ¿Ya tenés cuenta?{" "}
          <Link href="/login" className="font-medium text-foreground hover:underline">
            Ingresá
          </Link>
        </>
      }
    >
      <SignUpForm />
    </AuthCard>
  );
}
