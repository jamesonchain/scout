import { describe, expect, it } from "vitest";
import fixture from "./__fixtures__/brand.json";
import { parseBrand } from "./brand";

describe("parseBrand", () => {
  const brand = parseBrand(fixture)!;

  it("reads identity and logos", () => {
    expect(brand.name).toBe("A-Denver Roofing");
    expect(brand.slogan).toBe("Denver Roofing Experts You Can Rely On Since 1977");
    expect(brand.logoUrl).toMatch(/^https:\/\/media\.brand\.dev\/.+\.png$/);
    expect(brand.iconUrl).toMatch(/^https:\/\//);
  });

  it("orders colors by role and removes duplicates", () => {
    expect(brand.colors).toEqual([
      { hex: "#e5202a", role: "primary", name: "Fiery Red" },
      { hex: "#102438", role: "background" },
      { hex: "#ffffff", role: "text", name: "White" },
      { hex: "#4c4c4c", role: "accent", name: "Shady Character" },
    ]);
  });

  it("reads fonts with where they are used", () => {
    expect(brand.fonts[0]).toEqual({ name: "bebas-neue-pro-expanded", usage: "h1, h2" });
  });

  it("reads socials and the address", () => {
    expect(brand.socials.map((s) => s.type)).toEqual(["instagram", "yelp", "linkedin", "youtube"]);
    expect(brand.address).toBe("1600 Broadway #1600, Denver, CO 80202");
    expect(brand.email).toBeNull();
  });

  it("returns null when the lookup found nothing", () => {
    expect(parseBrand({ brand: { name: null, logo: null, colors: null, fonts: [] } })).toBeNull();
    expect(parseBrand({ error: "not found" })).toBeNull();
  });

  it("skips invalid colors and URLs", () => {
    const parsed = parseBrand({
      brand: { name: "Acme", colors: { primary: "red", palette: [{ hex: "#ABCDEF" }] }, logo: { light: { url: "not a url" } }, fonts: [] },
    });
    expect(parsed).toMatchObject({ name: "Acme", logoUrl: null, colors: [{ hex: "#abcdef", role: "accent" }] });
  });
});
