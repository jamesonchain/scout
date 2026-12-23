import { describe, expect, it } from "vitest";
import { NICHES, matchNiche, nicheHint, osmTagsForNiche } from "./niches";
import { SUGGESTED_NICHES } from "./onboarding";

describe("osmTagsForNiche", () => {
  it.each([
    ["Plumbers", [["craft", "plumber"]]],
    ["Emergency plumbing", [["craft", "plumber"]]],
    ["Dentists", [["amenity", "dentist"], ["healthcare", "dentist"]]],
    ["Auto repair", [["shop", "car_repair"], ["shop", "tyres"]]],
    ["Law firms", [["office", "lawyer"]]],
    ["Estate agents", [["office", "estate_agent"]]],
  ])("maps %s", (niche, tags) => {
    expect(osmTagsForNiche(niche)).toEqual(tags);
  });

  it("covers the niches people sell websites to", () => {
    for (const niche of ["Restaurants", "Salons", "Gyms", "Lawyers", "Real estate", "Cafes", "Cleaning", "Beauty", "Clinics", "Contractors"]) {
      expect(osmTagsForNiche(niche), niche).not.toEqual([]);
    }
  });

  it("matches short keywords as whole words, singular or plural", () => {
    expect(matchNiche("Vet clinics")?.id).toBe("vets");
    expect(matchNiche("Bars")?.id).toBe("bars");
    expect(matchNiche("Day spas")?.id).toBe("beauty");
    expect(matchNiche("Space rentals")).toBeNull();
  });

  it("puts specific phrases before general ones", () => {
    expect(matchNiche("Car dealers")?.id).toBe("car-dealers");
    expect(matchNiche("Barbers")?.id).toBe("barbers");
    expect(matchNiche("Dog groomers")?.id).toBe("pet-groomers");
  });

  it("returns nothing for unmapped niches", () => {
    expect(matchNiche("Escape rooms")).toBeNull();
    expect(osmTagsForNiche("Escape rooms")).toEqual([]);
  });

  it("maps every suggested onboarding niche", () => {
    for (const niche of SUGGESTED_NICHES) {
      expect(osmTagsForNiche(niche), niche).not.toEqual([]);
    }
  });

  it("maps every catalog label to itself", () => {
    for (const niche of NICHES) {
      expect(matchNiche(niche.label)?.id, niche.label).toBe(niche.id);
    }
  });

  it("has unique ids", () => {
    expect(new Set(NICHES.map((n) => n.id)).size).toBe(NICHES.length);
  });
});

describe("nicheHint", () => {
  it("invites a choice before anything is typed", () => {
    expect(nicheHint("")).toMatch(/Pick one from the list/);
  });

  it("names the category a free text niche maps to", () => {
    expect(nicheHint("emergency plumbing")).toBe("Matched to Plumbers: Scout searches map listings in that category.");
    expect(nicheHint("Plumbers")).toBe("Scout searches map listings in this category.");
  });

  it("says unmapped niches are matched on names", () => {
    expect(nicheHint("Escape rooms")).toMatch(/business names/);
  });
});
