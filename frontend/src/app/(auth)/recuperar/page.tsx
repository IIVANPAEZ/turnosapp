import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { APP_NAME, SUPPORT_WHATSAPP } from "@/lib/config";
import { whatsAppLink } from "@/lib/whatsapp";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Recuperar contraseña", robots: { index: false, follow: false } };

/**
 * Recuperar la contraseña por email: el link llega desde no-responder@turno-py.com (Resend como SMTP
 * de Supabase) y pasa por /auth/confirm → /actualizar-clave. Si el mail no llega, queda el WhatsApp de soporte.
 */
export default function ForgotPasswordPage() {
  const chat = whatsAppLink(
    SUPPORT_WHATSAPP,
    `Hola, necesito recuperar la contraseña de mi cuenta de ${APP_NAME}. Mi email es: `,
  );

  return (
    <AuthCard
      title="Recuperá tu contraseña"
      description="Te enviamos un link por email para crear una nueva."
      footer={
        <div className="flex flex-col gap-2">
          <Link href="/login" className="font-medium text-foreground hover:underline">
            Volver a ingresar
          </Link>
          {chat && (
            <span>
              ¿No te llega el mail?{" "}
              <a href={chat} target="_blank" rel="noopener noreferrer" className="font-medium text-foreground hover:underline">
                Escribinos por WhatsApp
              </a>
            </span>
          )}
        </div>
      }
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
