import { describe, expect, it } from "vitest";
import { extractMapsUrl, GOOGLE_MAPS_URL_RE } from "@/lib/business/maps";

describe("ubicación en el mapa", () => {
  it.each([
    "https://maps.app.goo.gl/AbC123xyz",
    "https://goo.gl/maps/AbC123",
    "https://www.google.com/maps/place/Asunci%C3%B3n/@-25.28,-57.63,13z",
    "https://www.google.com.py/maps/place/Algo",
    "https://google.com/maps?q=-25.28,-57.63",
    "https://maps.google.com/?q=-25.28,-57.63",
  ])("acepta %s", (url) => expect(GOOGLE_MAPS_URL_RE.test(url)).toBe(true));

  it.each([
    "http://maps.app.goo.gl/AbC123", // sin https
    "https://evil.com/maps.app.goo.gl/x",
    "https://maps.app.goo.gl.evil.com/x",
    "https://www.google.com/search?q=peluqueria",
    "javascript:alert(1)",
  ])("rechaza %s", (url) => expect(GOOGLE_MAPS_URL_RE.test(url)).toBe(false));

  it("saca el link del texto que se copia al compartir desde el celular", () => {
    expect(extractMapsUrl("Barbería El Centro\nhttps://maps.app.goo.gl/AbC123 ")).toBe("https://maps.app.goo.gl/AbC123");
    expect(extractMapsUrl("  ")).toBe("");
  });
});
