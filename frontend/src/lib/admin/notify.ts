import "server-only";

import { after } from "next/server";
import { APP_NAME } from "@/lib/config";
import { buildNotification, type NotifyRow } from "./notify-format";

export type { NotifyRow };

/**
 * Avisos por email a TurnoPy (no a los clientes): negocio nuevo y plan pago elegido.
 * Se mandan con la API de Resend después de responder (after), así nunca demoran ni rompen
 * lo que hace el usuario. Sin RESEND_API_KEY o ADMIN_NOTIFY_EMAIL no se manda nada.
 * Las cuentas de las pruebas automáticas (…@turnosapp-test.dev) no generan avisos.
 */

const FROM = `${APP_NAME} <no-responder@turno-py.com>`;
const TEST_EMAIL_DOMAIN = "@turnosapp-test.dev";

/** Programa el aviso para después de la respuesta. `ownerEmail` sirve para saltear las cuentas de prueba. */
export function notifyAdmin(title: string, rows: NotifyRow[], ownerEmail: string | null) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.ADMIN_NOTIFY_EMAIL;
  if (!apiKey || !to) return;
  if (ownerEmail?.endsWith(TEST_EMAIL_DOMAIN)) return;

  const { subject, text, html } = buildNotification(title, rows);
  after(async () => {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: FROM, to: [to], subject, text, html }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) console.error("[aviso] Resend respondió", res.status, (await res.text()).slice(0, 300));
    } catch (e) {
      console.error("[aviso] no se pudo mandar:", e instanceof Error ? e.message : e);
    }
  });
}
