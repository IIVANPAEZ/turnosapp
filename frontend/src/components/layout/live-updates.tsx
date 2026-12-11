"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellRing, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/database.types";
import { localParts, todayYMD } from "@/lib/time/zone";
import { relativeDay } from "@/lib/whatsapp";

type NewBooking = { id: string; name: string; service: string; when: string };

/** Cuánto tiempo oculta tiene que estar la pestaña para refrescar al volver. */
const STALE_AFTER_MS = 15_000;
/** Cuánto queda a la vista el aviso de reserva nueva. */
const NOTICE_MS = 12_000;

/**
 * Panel en vivo:
 * 1. Escucha los cambios en los turnos del negocio (Supabase Realtime) y refresca la página.
 * 2. Respaldo: refresca al volver a la pestaña/app (si estuvo oculta un rato) y al recuperar internet.
 * 3. Avisa "Nueva reserva" cuando entra una reserva online (no un cambio de horario).
 */
export function LiveUpdates({ businessId, timeZone }: { businessId: string; timeZone: string }) {
  const router = useRouter();
  const [notice, setNotice] = useState<NewBooking | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const supabase = createClient();
    // Varios eventos juntos (p. ej. un cambio de horario = alta + baja) → un solo refresco.
    const refresh = () => {
      clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => router.refresh(), 400);
    };

    const onInsert = async (row: Tables<"appointments">) => {
      if (row.source !== "online") return;
      const [{ data: previous }, { data: client }] = await Promise.all([
        // Si otro turno apunta a este, es un cambio de horario (ya se avisa en "Tus clientes hicieron…").
        supabase.from("appointments").select("id").eq("rescheduled_to", row.id).limit(1),
        supabase.from("clients").select("full_name").eq("id", row.client_id).maybeSingle(),
      ]);
      if (previous?.length) return;
      const start = localParts(new Date(row.starts_at), timeZone);
      setNotice({
        id: row.id,
        name: client?.full_name ?? "Un cliente",
        service: row.service_name,
        when: `${relativeDay(start.ymd, todayYMD(timeZone))} a las ${start.hhmm}`,
      });
    };

    // Primero la sesión: si el canal se une sin ella, entra como anónimo y RLS no deja pasar ningún turno.
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled || !data.session) return;
      await supabase.realtime.setAuth(data.session.access_token);
      if (cancelled) return;
      channel = supabase
        .channel(`turnos:${businessId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "appointments", filter: `business_id=eq.${businessId}` },
          (payload) => {
            refresh();
            if (payload.eventType === "INSERT") void onInsert(payload.new as Tables<"appointments">);
          },
        )
        .subscribe();
    })();

    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > STALE_AFTER_MS) refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", refresh);

    return () => {
      clearTimeout(refreshTimer.current);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", refresh);
      cancelled = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [businessId, timeZone, router]);

  // El aviso se va solo después de unos segundos.
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(id);
  }, [notice]);

  if (!notice) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-sm items-start gap-3 rounded-2xl bg-card p-4 shadow-[0_18px_50px_-12px_rgb(15_23_42/0.35)] ring-1 ring-border md:inset-x-auto md:right-6 md:bottom-6"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <BellRing className="size-4.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Nueva reserva online</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{notice.name}</span> · {notice.service}, {notice.when}
        </p>
        <Link
          href="/dashboard"
          onClick={() => setNotice(null)}
          className="mt-2 inline-flex text-sm font-semibold text-primary hover:underline"
        >
          Ver en Inicio
        </Link>
      </div>
      <button
        type="button"
        onClick={() => setNotice(null)}
        aria-label="Cerrar aviso"
        className="-mt-1 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-inset hover:text-foreground"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
