import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { APP_NAME, SUPPORT_WHATSAPP } from "@/lib/config";
import { whatsAppLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Recuperar contraseña", robots: { index: false, follow: false } };

/**
 * Por ahora la contraseña se recupera por WhatsApp con soporte (no hay correo propio configurado).
 * El formulario por email (forgot-password-form.tsx + /auth/confirm + /actualizar-clave) queda
 * listo para cuando se conecte un servicio de correo: basta con volver a mostrarlo acá.
 */
export default function ForgotPasswordPage() {
  const chat = whatsAppLink(
    SUPPORT_WHATSAPP,
    `Hola, necesito recuperar la contraseña de mi cuenta de ${APP_NAME}. Mi email es: `,
  );

  return (
    <AuthCard
      title="Recuperá tu contraseña"
      description="Escribinos por WhatsApp y te ayudamos a entrar de nuevo. Contanos con qué email te registraste."
      footer={
        <Link href="/login" className="font-medium text-foreground hover:underline">
          Volver a ingresar
        </Link>
      }
    >
      <Button
        render={<a href={chat ?? "#"} target="_blank" rel="noopener noreferrer" />}
        nativeButton={false}
        className="h-11 w-full bg-success text-[15px] text-primary-foreground hover:bg-[color-mix(in_oklch,var(--success),black_12%)]"
      >
        <MessageCircle className="size-4" /> Escribir por WhatsApp
      </Button>
    </AuthCard>
  );
}
