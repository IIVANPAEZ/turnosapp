import { describe, expect, it } from "vitest";
import { buildNotification } from "@/lib/admin/notify-format";

describe("aviso por email a TurnoPy", () => {
  it("muestra solo los datos que hay y escapa lo que escribió el usuario", () => {
    const n = buildNotification("Nuevo negocio: <b>Peluquería</b>\nAna", [
      ["Negocio", "<script>alert(1)</script> & Cía"],
      ["Ciudad", null],
      ["WhatsApp", ""],
      ["Eligió", "Prueba gratis de 14 días"],
    ]);
    expect(n.subject).toBe("Nuevo negocio: <b>Peluquería</b> Ana");
    expect(n.text).toContain("Negocio: <script>alert(1)</script> & Cía");
    expect(n.text).not.toContain("Ciudad");
    expect(n.text).not.toContain("WhatsApp");
    expect(n.text).toContain("/admin");
    expect(n.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt; &amp; Cía");
    expect(n.html).not.toContain("<script>");
    expect(n.html).toContain("&lt;b&gt;Peluquería&lt;/b&gt;");
  });
});
