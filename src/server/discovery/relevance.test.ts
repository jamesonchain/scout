import { describe, expect, it } from "vitest";
import mapsFixture from "./__fixtures__/context-dev-google-maps.json";
import { normalizeGooglePlaces } from "./normalize/google-maps";
import { isRelevantToNiche, nicheWords } from "./relevance";
import type { DiscoveredBusiness } from "./types";

const maps = normalizeGooglePlaces(mapsFixture.parsed.data);

const listing = (overrides: Partial<DiscoveredBusiness>): DiscoveredBusiness => ({
  name: "Chase Bank",
  domain: "chase.com",
  website: "https://chase.com",
  phone: null,
  email: null,
  address: null,
  city: null,
  region: null,
  postalCode: null,
  country: null,
  latitude: null,
  longitude: null,
  category: "Bank",
  rating: null,
  reviewCount: null,
  source: "context_dev",
  sourceId: "x",
  via: "maps",
  raw: { categories: ["Bank", "ATM"] },
  ...overrides,
});

describe("nicheWords", () => {
  it("uses catalog keywords for known niches and stems for others", () => {
    expect(nicheWords("Plumbers")).toEqual(["plumb"]);
    expect(nicheWords("Escape rooms")).toEqual(["escape", "room"]);
    expect(nicheWords("Shops and services")).toEqual([]);
  });
});

describe("isRelevantToNiche", () => {
  it("keeps the plumbers and drops the pest control listing from the recorded Maps search", () => {
    const kept = maps.filter((b) => isRelevantToNiche(b, "Plumbers")).map((b) => b.name);
    expect(kept).toContain("Clarke Kent Plumbing");
    expect(kept).toContain("1st Home & Commercial Services");
    expect(kept).not.toContain("ABC Home & Commercial Services - Pest Control Department");
  });

  it("drops a bank from a plumber search", () => {
    expect(isRelevantToNiche(listing({}), "Plumbers")).toBe(false);
  });

  it("matches on the name when categories say little", () => {
    expect(isRelevantToNiche(listing({ name: "Bright Smile Dental", category: null, raw: {} }), "Dentists")).toBe(true);
  });

  it("trusts OpenStreetMap tags", () => {
    expect(isRelevantToNiche(listing({ via: "osm" }), "Plumbers")).toBe(true);
  });
});
