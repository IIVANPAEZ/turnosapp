import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "./login-form";
import { SIGNUP_OPEN } from "@/lib/config";

export const metadata: Metadata = { title: "Ingresar" };

export default function LoginPage() {
  return (
    <AuthCard
      title="Ingresá a tu cuenta"
      description="Gestioná tus turnos, clientes e ingresos."
      footer={
        <>
          ¿No tenés cuenta?{" "}
          <Link href="/registro" className="font-medium text-foreground hover:underline">
            {SIGNUP_OPEN ? "Creá tu cuenta" : "Pedí la tuya"}
          </Link>
        </>
      }
    >
      {/* El form lee ?next= y ?error= de la URL: con cacheComponents va dentro de Suspense. */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
