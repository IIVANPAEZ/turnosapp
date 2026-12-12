import { SUPPORT_WHATSAPP } from "@/lib/config";
import { whatsAppLink } from "@/lib/whatsapp";

/** WhatsApp de TurnoPy para pedir una cuenta (con el plan, si lo eligió en la landing). */
export function requestAccountLink(plan?: "Básico" | "Profesional"): string {
  const text = plan
    ? `Hola, quiero mi cuenta de TurnoPy con el plan ${plan}.`
    : "Hola, quiero mi cuenta de TurnoPy.";
  return whatsAppLink(SUPPORT_WHATSAPP, text)!;
}
