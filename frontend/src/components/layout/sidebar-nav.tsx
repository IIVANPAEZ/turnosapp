"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { dashboardNav, findActiveItem } from "@/lib/navigation";

/** Solo para quien administra TurnoPy: va en Cuenta, debajo de Configuración. */
const ADMIN_ITEM = { href: "/admin", label: "Administración", icon: ShieldCheck };

export function SidebarNav({ onNavigate, admin }: { onNavigate?: () => void; admin?: boolean }) {
  const active = findActiveItem(usePathname());
  const sections = admin
    ? dashboardNav.map((s) => (s.label === "Cuenta" ? { ...s, items: [...s.items, ADMIN_ITEM] } : s))
    : dashboardNav;

  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-3">
      {sections.map((section) => (
        <div key={section.label}>
          <p className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-[0.1em] text-sidebar-muted uppercase">
            {section.label}
          </p>
          <div className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = active?.href === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-sidebar-primary font-semibold text-sidebar-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.12)]"
                      : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    "focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
                  )}
                >
                  <Icon
                    className={cn("size-4.25", isActive ? "text-sidebar-primary-foreground" : "text-sidebar-muted group-hover:text-sidebar-accent-foreground")}
                    strokeWidth={isActive ? 2.1 : 1.7}
                  />
                  <span className="flex-1">{item.label}</span>
                  {isActive && <span className="size-1.5 rounded-full bg-sidebar-primary-foreground/80" aria-hidden="true" />}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
