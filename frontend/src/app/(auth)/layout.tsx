import type { Metadata } from "next";
import { BrandHero } from "@/components/brand-hero";
import { KeepFocusedVisible } from "@/components/auth/keep-focused-visible";

// App instalable desde el login (ver app/app.webmanifest).
export const metadata: Metadata = { manifest: "/app.webmanifest" };

/**
 * Layout de las pantallas de acceso: panel de marca + formulario.
 * Celular: marca arriba, formulario abajo. Escritorio: lado a lado.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <KeepFocusedVisible />
      <BrandHero compact className="border-b lg:border-r lg:border-b-0" />
      {/* pb grande en el celular: deja lugar para subir el formulario por encima del teclado. */}
      <div className="flex items-start justify-center px-6 pt-8 pb-[40vh] sm:px-10 lg:items-center lg:py-16">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </main>
  );
}
