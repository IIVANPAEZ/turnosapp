import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/dal";
import { signOutToSignUp } from "@/lib/auth/actions";
import { SignUpForm } from "./signup-form";
import { MessageCircle } from "lucide-react";
import { SIGNUP_OPEN } from "@/lib/config";
import { requestAccountLink } from "@/lib/account-request";
import { parseBilling, parsePaidPlan, PLAN_LABELS, TRIAL_DAYS, type Billing } from "@/lib/plans";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function SignUpPage({ searchParams }: PageProps<"/registro">) {
  // Registro cerrado (SIGNUP_OPEN = false): las cuentas las crea TurnoPy y acá se explica cómo pedirla.
  if (!SIGNUP_OPEN) return <RequestAccount />;
  // La sesión se lee en cada visita: va dentro de Suspense (cacheComponents).
  return (
    <Suspense fallback={<SignUp plan={null} billing="mensual" />}>
      <SignUpOrSession searchParams={searchParams} />
    </Suspense>
  );
}

/** Con una sesión abierta no se muestra el formulario: se avisa y se ofrece cerrarla (no se manda al panel). */
async function SignUpOrSession({ searchParams }: { searchParams: PageProps<"/registro">["searchParams"] }) {
  // Plan elegido en la landing (?plan=prueba|basico|profesional, ?pago=anual): sigue hasta "Elegí tu plan".
  const { plan, pago } = await searchParams;
  const user = await getCurrentUser();
  if (!user) return <SignUp plan={typeof plan === "string" ? plan : null} billing={parseBilling(pago)} />;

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

/** Registro cerrado: la cuenta se pide por WhatsApp y TurnoPy la crea cuando el negocio paga. */
function RequestAccount() {
  return (
    <AuthCard
      title="Pedí tu cuenta"
      description="Escribinos por WhatsApp: te contamos los planes y, cuando recibimos la transferencia, te pasamos tu cuenta lista para entrar."
      footer={
        <>
          ¿Ya tenés cuenta?{" "}
          <Link href="/login" className="font-medium text-foreground hover:underline">
            Ingresá
          </Link>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ol className="flex flex-col gap-3 text-sm">
          {[
            "Nos escribís y elegís tu plan.",
            "Transferís el primer mes.",
            "Te pasamos tu email y contraseña para entrar, y cargás tu negocio en minutos.",
          ].map((step, i) => (
            <li key={step} className="flex items-start gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft font-mono text-xs font-semibold text-primary tabular">
                {i + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
        <Button
          render={<a href={requestAccountLink()} target="_blank" rel="noopener noreferrer" />}
          nativeButton={false}
          className="h-11 w-full bg-success text-[15px] text-primary-foreground hover:bg-[color-mix(in_oklch,var(--success),black_12%)]"
        >
          <MessageCircle /> Pedir mi cuenta por WhatsApp
        </Button>
      </div>
    </AuthCard>
  );
}

function SignUp({ plan, billing }: { plan: string | null; billing: Billing }) {
  const paid = parsePaidPlan(plan);
  return (
    <AuthCard
      title="Creá tu cuenta"
      description={
        paid
          ? `Elegiste el plan ${PLAN_LABELS[paid]}${billing === "anual" ? " con pago anual" : ""}. Creá tu cuenta y configurá tu negocio; después te contamos cómo pagarlo.`
          : `Probá TurnoPy gratis ${TRIAL_DAYS} días, sin tarjeta. En el siguiente paso configurás tu negocio.`
      }
      footer={
        <>
          ¿Ya tenés cuenta?{" "}
          <Link href="/login" className="font-medium text-foreground hover:underline">
            Ingresá
          </Link>
        </>
      }
    >
      <SignUpForm plan={plan} billing={billing} />
    </AuthCard>
  );
}
