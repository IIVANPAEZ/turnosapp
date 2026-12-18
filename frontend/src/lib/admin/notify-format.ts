import { SITE_URL } from "@/lib/config";

/** Mail de aviso a TurnoPy: título y filas "dato: valor" (las vacías no se muestran). */
export type NotifyRow = [label: string, value: string | null | undefined];

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Arma el mail (texto y HTML). */
export function buildNotification(title: string, rows: NotifyRow[]) {
  const shown = rows.filter((r): r is [string, string] => !!r[1]);
  const adminUrl = `${SITE_URL}/admin`;
  const text = [title, "", ...shown.map(([k, v]) => `${k}: ${v}`), "", `Ver en Administración: ${adminUrl}`].join("\n");
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:15px;color:#0f172a">
<p style="font-size:17px;font-weight:600;margin:0 0 12px">${escapeHtml(title)}</p>
<table style="border-collapse:collapse">${shown
    .map(
      ([k, v]) =>
        `<tr><td style="padding:4px 16px 4px 0;color:#64748b">${escapeHtml(k)}</td><td style="padding:4px 0">${escapeHtml(v)}</td></tr>`,
    )
    .join("")}</table>
<p style="margin:20px 0 0"><a href="${adminUrl}" style="background:#1e40af;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">Ver en Administración</a></p>
</div>`;
  // Sin saltos de línea en el asunto (lo arma texto del usuario).
  return { subject: title.replace(/[\r\n]+/g, " ").slice(0, 150), text, html };
}

