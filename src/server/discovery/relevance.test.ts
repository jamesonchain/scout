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

  it("drops a listing whose name matches but whose category is another trade", () => {
    expect(
      isRelevantToNiche(listing({ name: "Plumbing Supplies Direct", category: "Hardware store", raw: { categories: ["Hardware store"] } }), "Plumbers"),
    ).toBe(false);
    expect(isRelevantToNiche(listing({ name: "Smile Dental Lab", category: "Bank", raw: {} }), "Dentists")).toBe(false);
  });

  it("lets the name decide when the category is generic", () => {
    expect(
      isRelevantToNiche(listing({ name: "JDS Electrical & Plumbing", category: "Contractor", raw: { categories: ["Contractor"] } }), "Plumbers"),
    ).toBe(true);
    expect(isRelevantToNiche(listing({ name: "Acme Holdings", category: "Contractor", raw: {} }), "Plumbers")).toBe(false);
  });

  it("matches a category in any listed form", () => {
    expect(isRelevantToNiche(listing({ name: "Tasala HQ", category: "Beauty salon", raw: {} }), "Hair salons")).toBe(true);
    expect(isRelevantToNiche(listing({ name: "Kunik", category: "Orthodontist", raw: {} }), "Dentists")).toBe(true);
  });

  it("judges by the main categories, not one ticked far down the list", () => {
    const travel = listing({
      name: "Belaruz Hedryz Nigeria Enterprises",
      category: "Travel agency",
      raw: {
        categories: ["Travel agency", "Computer accessories store", "General contractor", "Import export company", "Real estate agent", "Real estate consultant"],
      },
    });
    expect(isRelevantToNiche(travel, "Real estate agents")).toBe(false);
    const agency = listing({ name: "Centre for Online Business", category: "Real estate agency", raw: { categories: ["Real estate agency", "Book publisher"] } });
    expect(isRelevantToNiche(agency, "Real estate agents")).toBe(true);
    const second = listing({ name: "Lagos Homes", category: "Interior designer", raw: { categories: ["Interior designer", "Real estate consultant"] } });
    expect(isRelevantToNiche(second, "Real estate agents")).toBe(true);
  });

  it("checks a stored business with its search's source", () => {
    expect(isRelevantToNiche({ name: "Rose City Rolls", category: "Bakery", via: "maps", raw: null }, "Bakeries")).toBe(true);
    expect(isRelevantToNiche({ name: "Wanderlust Tours", category: "Travel agency", via: "maps", raw: null }, "Real estate agents")).toBe(false);
  });

  it("trusts OpenStreetMap tags", () => {
    expect(isRelevantToNiche(listing({ via: "osm" }), "Plumbers")).toBe(true);
  });
});
