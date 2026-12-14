import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { APP_NAME } from "@/lib/config";

/* Imagen que aparece al compartir el link (WhatsApp, Facebook, LinkedIn, X). */

export const alt = `${APP_NAME} · Tu agenda de turnos, siempre en orden`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const accentFrom = APP_NAME.length - 2;
  // La tipografía de los títulos de la app (Plus Jakarta Sans), desde assets/fonts.
  const [bold, medium] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/PlusJakartaSans-Bold.woff")),
    readFile(join(process.cwd(), "assets/fonts/PlusJakartaSans-Medium.woff")),
  ]);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          color: "#ffffff",
          fontFamily: "Jakarta",
          backgroundColor: "#1e40af",
          backgroundImage:
            "radial-gradient(circle at 100% 0%, rgba(56,189,248,0.35) 0%, rgba(30,64,175,0) 55%), radial-gradient(circle at 0% 100%, rgba(15,29,69,0.6) 0%, rgba(30,64,175,0) 60%)",
        }}
      >
        {/* Logo + nombre */}
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <svg width="76" height="76" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="9" fill="#ffffff" />
            <g stroke="#1e40af" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9.5 10.5h13M16 10.5v6" strokeWidth="3.4" />
              <path d="M11.5 20.5l3.4 3.2 6.2-6.4" strokeWidth="3.2" />
            </g>
          </svg>
          <div style={{ display: "flex", fontSize: 48, fontWeight: 700, letterSpacing: -1 }}>
            {APP_NAME.slice(0, accentFrom)}
            <span style={{ color: "#8fb0ff" }}>{APP_NAME.slice(accentFrom)}</span>
          </div>
        </div>

        {/* Mensaje */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.02, letterSpacing: -3 }}>Tu agenda,</div>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.02, letterSpacing: -3, color: "#bcd0ff" }}>
            siempre en orden.
          </div>
          <div style={{ marginTop: 28, fontSize: 32, fontWeight: 500, color: "rgba(255,255,255,0.85)" }}>
            Reservas online y recordatorios por WhatsApp para tu negocio.
          </div>
        </div>

        {/* Pie */}
        <div style={{ display: "flex", gap: 16, fontSize: 24, fontWeight: 500 }}>
          {["Precios en guaraníes", "Feriados de Paraguay", "Sin instalar nada"].map((t) => (
            <div
              key={t}
              style={{
                display: "flex",
                padding: "10px 20px",
                borderRadius: 999,
                backgroundColor: "rgba(255,255,255,0.12)",
                border: "1px solid rgba(255,255,255,0.25)",
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Jakarta", data: bold, weight: 700, style: "normal" },
        { name: "Jakarta", data: medium, weight: 500, style: "normal" },
      ],
    },
  );
}
