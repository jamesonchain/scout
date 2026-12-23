import { describe, expect, it, vi } from "vitest";
// Written by hand in the response shape Google documents for Text Search (New); no live call was made.
import fixture from "../__fixtures__/google-places-text-search.json";
import { PLACES_FIELD_MASK, PLACES_TEXT_SEARCH_URL, normalizePlacesText, searchPlacesText } from "./google-places";
import { ProviderError } from "./http";

const tile = { south: 53.47, west: -2.25, north: 53.5, east: -2.2 };

describe("searchPlacesText", () => {
  it("asks for one page inside the tile with the field mask and key", async () => {
    const fetchStub = vi.fn().mockResolvedValue(Response.json(fixture));
    await searchPlacesText({ query: "plumbers", tile, apiKey: "k" }, fetchStub);
    const [url, init] = fetchStub.mock.calls[0]!;
    expect(url).toBe(PLACES_TEXT_SEARCH_URL);
    expect(init.headers).toMatchObject({ "X-Goog-Api-Key": "k", "X-Goog-FieldMask": PLACES_FIELD_MASK });
    expect(JSON.parse(init.body)).toEqual({
      textQuery: "plumbers",
      pageSize: 20,
      locationRestriction: { rectangle: { low: { latitude: 53.47, longitude: -2.25 }, high: { latitude: 53.5, longitude: -2.2 } } },
    });
  });

  it("throws a provider error on HTTP failures", async () => {
    const fetchStub = vi.fn().mockResolvedValue(new Response("denied", { status: 403 }));
    await expect(searchPlacesText({ query: "x", tile, apiKey: "k" }, fetchStub)).rejects.toBeInstanceOf(ProviderError);
  });
});

describe("normalizePlacesText", () => {
  const { businesses, nextPageToken } = normalizePlacesText(fixture);

  it("normalizes places with a website", () => {
    expect(businesses[0]).toMatchObject({
      name: "Northern Quarter Plumbing & Heating",
      domain: "nqplumbing.co.uk",
      phone: "+44 161 496 0012",
      city: "Manchester",
      postalCode: "M4 1SH",
      countryCode: "GB",
      category: "Plumber",
      rating: 4.7,
      reviewCount: 63,
      source: "google_places",
      via: "places",
    });
    expect(businesses[0]?.website).not.toContain("utm_");
  });

  it("keeps a place without a website and drops one with no way to reach it", () => {
    expect(businesses).toHaveLength(2);
    expect(businesses[1]).toMatchObject({ name: "Dave's Drains", website: null, phone: "+44 7700 900123" });
  });

  it("passes the next page token on", () => {
    expect(nextPageToken).toBe("sample-next-page");
    expect(normalizePlacesText({ places: [] }).nextPageToken).toBeNull();
  });
});
