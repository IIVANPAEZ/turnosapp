import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Plus_Jakarta_Sans, Spline_Sans_Mono } from "next/font/google";
import { APP_NAME, SITE_URL } from "@/lib/config";
import { OfflineBanner } from "@/components/pwa/offline-banner";
import "./globals.css";

// Tipografía del diseño de Stitch que eligió el usuario:
// títulos y encabezados (h1–h4 y la marca).
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

// Textos, botones, pestañas y navegación.
const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

// Horarios, contadores, montos y links: números alineados.
const splineMono = Spline_Sans_Mono({
  variable: "--font-spline-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  // Base para los links absolutos (vista previa al compartir en WhatsApp, Instagram…).
  metadataBase: new URL(SITE_URL),
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description:
    "Agenda de turnos online para negocios de Paraguay: tus clientes reservan solos desde tu link y les mandás el recordatorio por WhatsApp.",
  applicationName: APP_NAME,
  // Vista previa al compartir: la imagen sale de app/opengraph-image.tsx.
  openGraph: { siteName: APP_NAME, locale: "es_PY", type: "website" },
  twitter: { card: "summary_large_image" },
  // iPhone: "Agregar a inicio" la abre a pantalla completa (ícono: app/apple-icon.png).
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  // Un solo tema (blanco + azul): barra del navegador blanca, sin modo oscuro.
  themeColor: "#ffffff",
  colorScheme: "light",
  // Usa toda la pantalla del iPhone; cada barra fija respeta env(safe-area-inset-*).
  viewportFit: "cover",
  // Android: al abrir el teclado la página se achica (en vez de quedar tapada), así el campo se ve.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${jakarta.variable} ${instrument.variable} ${splineMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <OfflineBanner />
        {children}
      </body>
    </html>
  );
}
