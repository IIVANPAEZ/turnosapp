import { describe, expect, it } from "vitest";
import { mapEmbedUrl, pointFromMapsUrl } from "@/lib/business/maps";

describe("pointFromMapsUrl", () => {
  it("usa el punto del lugar (!3d!4d) antes que el centro de la vista", () => {
    const url =
      "https://www.google.com/maps/place/Kinesi%C3%B3logo/@-25.5160404,-57.3625611,17z/data=!4m6!3m5!1s0x0:0x0!8m2!3d-25.5161799!4d-57.3633434!16s";
    expect(pointFromMapsUrl(url)).toEqual({ lat: -25.5161799, lng: -57.3633434 });
  });
  it("sin lugar, usa el centro de la vista o ?q=", () => {
    expect(pointFromMapsUrl("https://www.google.com/maps/@-25.28,-57.63,15z")).toEqual({ lat: -25.28, lng: -57.63 });
    expect(pointFromMapsUrl("https://maps.google.com/?q=-25.3,-57.6")).toEqual({ lat: -25.3, lng: -57.6 });
  });
  it("un link corto o sin coordenadas no da punto", () => {
    expect(pointFromMapsUrl("https://maps.app.goo.gl/AbC123")).toBeNull();
    expect(pointFromMapsUrl("https://www.google.com/maps/@999,10,15z")).toBeNull();
  });
  it("arma el mapa para insertar", () => {
    expect(mapEmbedUrl({ lat: -25.5, lng: -57.3 })).toBe("https://maps.google.com/maps?q=-25.5,-57.3&z=16&hl=es&output=embed");
  });
});
