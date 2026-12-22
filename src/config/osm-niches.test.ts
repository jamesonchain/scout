import { describe, expect, it } from "vitest";
import { SUGGESTED_NICHES } from "./onboarding";
import { osmTagsForNiche } from "./osm-niches";

describe("osmTagsForNiche", () => {
  it.each([
    ["Plumbers", [["craft", "plumber"]]],
    ["Emergency plumbing", [["craft", "plumber"]]],
    ["Dentists", [["amenity", "dentist"], ["healthcare", "dentist"]]],
    ["Hair salons", [["shop", "hairdresser"]]],
    ["Auto repair", [["shop", "car_repair"]]],
    ["Law firms", [["office", "lawyer"]]],
  ])("maps %s", (niche, tags) => {
    expect(osmTagsForNiche(niche)).toEqual(tags);
  });

  it("matches short keywords as whole words, singular or plural", () => {
    expect(osmTagsForNiche("Vet clinics")).toEqual([["amenity", "veterinary"]]);
    expect(osmTagsForNiche("Bars")).toEqual([["amenity", "bar"], ["amenity", "pub"]]);
    expect(osmTagsForNiche("Day spas")).toEqual([["shop", "beauty"]]);
    expect(osmTagsForNiche("Space rentals")).toEqual([]);
  });

  it("returns an empty list for unmapped niches", () => {
    expect(osmTagsForNiche("Escape rooms")).toEqual([]);
  });

  it("maps every suggested onboarding niche", () => {
    for (const niche of SUGGESTED_NICHES) {
      expect(osmTagsForNiche(niche), niche).not.toEqual([]);
    }
  });
});
