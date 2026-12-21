import { Suspense } from "react";
import { getCurrentBusiness, isPlatformAdmin } from "@/lib/auth/dal";
import { Brand } from "./brand";
import { SidebarNav } from "./sidebar-nav";
import { SignOutButton } from "./sign-out-button";

/** Barra lateral azul noche, fija para pantallas medianas en adelante. */
export function AppSidebar() {
  return (
    <aside className="hidden w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
      <div className="px-4 pt-5 pb-4">
        <Brand
          tone="dark"
          subtitle={
            <Suspense fallback={<span className="inline-block h-2.5 w-20 animate-pulse rounded bg-sidebar-accent" />}>
              <BusinessName />
            </Suspense>
          }
        />
      </div>
      <Suspense fallback={<SidebarNav />}>
        <NavWithAdmin />
      </Suspense>
      <SignOutButton />
    </aside>
  );
}

async function BusinessName() {
  const current = await getCurrentBusiness();
  return <>{current?.business.name ?? "Gestión de turnos"}</>;
}

/** El menú, con Administración si el usuario administra TurnoPy. */
async function NavWithAdmin() {
  return <SidebarNav admin={await isPlatformAdmin()} />;
}
