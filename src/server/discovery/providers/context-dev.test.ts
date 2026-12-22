import { describe, expect, it, vi } from "vitest";
import type { ContextDevClient } from "@/server/providers/context-dev";
import mapsFixture from "../__fixtures__/context-dev-google-maps.json";
import searchFixture from "../__fixtures__/context-dev-search.json";
import { fetchMapsListings, googleMapsSearchUrl, searchBusinessWebsites } from "./context-dev";
import { ProviderError } from "./http";

const austin = { lat: 30.2711286, lng: -97.7436995 };

function stubClient(overrides: { scrape?: unknown; search?: unknown }) {
  const scrape = vi.fn().mockResolvedValue(overrides.scrape);
  const search = vi.fn().mockResolvedValue(overrides.search);
  return { client: { web: { scrape }, search } as unknown as ContextDevClient, scrape, search };
}

describe("googleMapsSearchUrl", () => {
  it("centers the search and zooms to the radius", () => {
    expect(googleMapsSearchUrl("Plumbers", "Austin, TX", austin, 10)).toBe(
      "https://www.google.com/maps/search/Plumbers%20in%20Austin%2C%20TX/@30.271129,-97.743700,12z",
    );
  });
});

describe("fetchMapsListings", () => {
  it("uses the google-maps prebuilt parser and reports credits", async () => {
    const { client, scrape } = stubClient({ scrape: mapsFixture });
    const result = await fetchMapsListings(client, { niche: "Plumbers", location: "Austin, TX", center: austin, radiusKm: 10 });
    expect(result.credits).toBe(1);
    expect(result.data).toEqual(mapsFixture.parsed.data);
    expect(scrape.mock.calls[0]![0]).toMatchObject({
      formats: { parse: true },
      parseParams: { type: "prebuilt", parser: "google-maps" },
    });
  });

  it("throws a provider error when parsing failed", async () => {
    const { client } = stubClient({
      scrape: { parsed: { requested: true, success: false, message: "blocked" }, key_metadata: { credits_consumed: 1 } },
    });
    await expect(
      fetchMapsListings(client, { niche: "x", location: "y", center: austin, radiusKm: 5 }),
    ).rejects.toBeInstanceOf(ProviderError);
  });
});

describe("searchBusinessWebsites", () => {
  it("searches for the niche in the location", async () => {
    const { client, search } = stubClient({ search: searchFixture });
    const result = await searchBusinessWebsites(client, { niche: "Plumbers", location: "Austin, TX" });
    expect(search).toHaveBeenCalledWith({ query: "Plumbers in Austin, TX", limit: 20 });
    expect(result.credits).toBe(2);
  });

  it("estimates credits when the response omits them", async () => {
    const { client } = stubClient({ search: { results: [] } });
    const result = await searchBusinessWebsites(client, { niche: "a", location: "b" });
    expect(result.credits).toBe(2);
  });
});
