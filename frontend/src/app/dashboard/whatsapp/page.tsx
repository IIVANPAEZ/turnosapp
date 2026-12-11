import { notFound } from "next/navigation";

// Oculto hasta que se construya la conexión de WhatsApp (Post-MVP): la ruta responde "no encontrada".
// Para reactivarlo, restaurar la PagePlaceholder y el ítem en src/lib/navigation.ts.
export default function Page() {
  notFound();
}
