import { LogOut } from "lucide-react";
import { signOut } from "@/lib/auth/actions";

/** Botón "Cerrar sesión" para el pie del sidebar. */
export function SignOutButton() {
  return (
    <form action={signOut} className="border-t border-sidebar-border px-3 py-3">
      <button
        type="submit"
        className="group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-[13.5px] text-sidebar-muted transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
      >
        <LogOut className="size-4.25 text-sidebar-muted group-hover:text-sidebar-accent-foreground" strokeWidth={1.7} />
        Cerrar sesión
      </button>
    </form>
  );
}
