import { describe, expect, it } from "vitest";
import { searchSchema } from "./search";

describe("searchSchema", () => {
  it("trims and collapses whitespace", () => {
    expect(searchSchema.parse({ niche: "  Hair   salons ", location: " Leeds,  UK ", radiusKm: "25" })).toEqual({
      niche: "Hair salons",
      location: "Leeds, UK",
      radiusKm: 25,
    });
  });

  it("defaults the radius", () => {
    expect(searchSchema.parse({ niche: "Dentists", location: "Austin" }).radiusKm).toBe(10);
    expect(searchSchema.parse({ niche: "Dentists", location: "Austin", radiusKm: "" }).radiusKm).toBe(10);
  });

  it("accepts the whole area", () => {
    expect(searchSchema.parse({ niche: "Salons", location: "Lagos, Nigeria", radiusKm: "0" }).radiusKm).toBe(0);
  });

  it("rejects radii that are not offered", () => {
    const result = searchSchema.safeParse({ niche: "Dentists", location: "Austin", radiusKm: 7 });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Choose a radius from the list.");
  });

  it("reads a picked city id and treats an empty one as typed text", () => {
    const base = { niche: "Plumbers", location: "Manchester, England, United Kingdom" };
    expect(searchSchema.parse({ ...base, placeId: "2643123" }).placeId).toBe(2643123);
    expect(searchSchema.parse({ ...base, placeId: "" }).placeId).toBeUndefined();
    expect(searchSchema.parse({ ...base, placeId: null }).placeId).toBeUndefined();
    expect(searchSchema.safeParse({ ...base, placeId: "abc" }).success).toBe(false);
  });

  it("names the field in length errors", () => {
    const result = searchSchema.safeParse({ niche: "D", location: "" });
    expect(result.error?.issues.map((i) => i.message)).toEqual([
      "Niche must be at least 2 characters.",
      "Location must be at least 2 characters.",
    ]);
  });
});
