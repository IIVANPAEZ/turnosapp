import type { Metadata } from "next";
import { Suspense } from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { HeaderAccount, HeaderAccountSkeleton } from "@/components/layout/header-account";
import { BottomNav } from "@/components/layout/bottom-nav";
import { TrialBanner } from "@/components/plan/trial-banner";

// App instalable: el manifiesto se enlaza solo en el panel y en el acceso (no en la página pública).
// Panel privado: fuera de los buscadores.
export const metadata: Metadata = { manifest: "/app.webmanifest", robots: { index: false, follow: false } };

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  // h-dvh: alto real de la pantalla del celular (sin la barra del navegador).
  return (
    // relative: nada posicionado se escapa del alto de la pantalla (si no, aparece un espacio en blanco abajo).
    <div className="relative flex h-dvh overflow-hidden">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AppHeader
          account={
            // Lee sesión y negocio (y redirige si faltan): va dentro de Suspense
            // para que el resto del panel se muestre sin esperar.
            <Suspense fallback={<HeaderAccountSkeleton />}>
              <HeaderAccount />
            </Suspense>
          }
        />
        {/* Prueba gratis / plan por vencer: días que quedan y link a elegir plan. */}
        <Suspense fallback={null}>
          <TrialBanner />
        </Suspense>
        <main className="flex-1 overflow-y-auto py-6 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] md:py-8 md:pr-8 md:pl-8">
          {children}
        </main>
        {/* Celular: barra de secciones abajo (el contenido termina arriba de ella). */}
        <BottomNav />
      </div>
    </div>
  );
}
