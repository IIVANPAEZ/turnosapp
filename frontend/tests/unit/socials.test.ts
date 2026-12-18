import { describe, expect, it } from "vitest";
import { parseSocialUser, SOCIALS } from "@/lib/business/socials";

describe("redes del negocio", () => {
  it("acepta @usuario, usuario o el link del perfil", () => {
    expect(parseSocialUser("instagram", "@barberia.elcentro")).toBe("barberia.elcentro");
    expect(parseSocialUser("instagram", "https://www.instagram.com/barberia.elcentro/?igsh=abc")).toBe("barberia.elcentro");
    expect(parseSocialUser("instagram", "instagram.com/barberia_py")).toBe("barberia_py");
    expect(parseSocialUser("tiktok", "https://www.tiktok.com/@barberia.py?lang=es")).toBe("barberia.py");
    expect(parseSocialUser("facebook", "https://m.facebook.com/BarberiaElCentro")).toBe("BarberiaElCentro");
    expect(parseSocialUser("facebook", "  ")).toBe("");
  });
  it("no acepta links de otra red ni nombres inválidos", () => {
    expect(parseSocialUser("instagram", "https://www.tiktok.com/@barberia")).toBeNull();
    expect(parseSocialUser("instagram", "https://evil.com/barberia")).toBeNull();
    expect(parseSocialUser("instagram", "barbería el centro")).toBeNull();
    expect(parseSocialUser("tiktok", "a")).toBeNull();
  });
  it("arma el link de cada red", () => {
    expect(SOCIALS.map((s) => s.url("tunegocio"))).toEqual([
      "https://www.instagram.com/tunegocio",
      "https://www.tiktok.com/@tunegocio",
      "https://www.facebook.com/tunegocio",
    ]);
  });
});
