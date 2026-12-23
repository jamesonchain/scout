import { describe, expect, it, vi } from "vitest";
import fixture from "../__fixtures__/nominatim-search.json";
import { ProviderError } from "./http";
import { geocodeLocation, parseNominatim } from "./nominatim";

describe("parseNominatim", () => {
  it("parses the recorded Austin response", () => {
    expect(parseNominatim(fixture)).toEqual({
      lat: 30.2649261,
      lng: -97.7474086,
      label: "Austin, Travis County, Texas, United States",
      city: "Austin",
      region: "Texas",
      country: "United States",
      countryCode: "US",
      bbox: { south: 30.0985133, north: 30.5166255, west: -97.9367663, east: -97.5605288 },
      kind: "place",
    });
  });

  it("tells cities, regions and countries apart", () => {
    const at = (addresstype: string, place_rank: number) =>
      parseNominatim([{ lat: "1", lon: "2", display_name: "X", addresstype, place_rank }])?.kind;
    expect(at("city", 16)).toBe("place");
    expect(at("state", 8)).toBe("region");
    expect(at("country", 4)).toBe("country");
  });

  it("leaves the box out when the geocoder gives none", () => {
    expect(parseNominatim([{ lat: "1", lon: "2", display_name: "X" }])?.bbox).toBeNull();
  });

  it("returns null when nothing matched", () => {
    expect(parseNominatim([])).toBeNull();
    expect(parseNominatim({ error: "x" })).toBeNull();
  });

  it("falls back to town or village names", () => {
    const place = parseNominatim([{ lat: "1", lon: "2", display_name: "Tiny", address: { village: "Tiny" } }]);
    expect(place?.city).toBe("Tiny");
  });
});

describe("geocodeLocation", () => {
  it("sends an identifying user agent and parses the result", async () => {
    const fetchStub = vi.fn().mockResolvedValue(Response.json(fixture));
    const place = await geocodeLocation("Austin, TX", fetchStub);
    expect(place?.city).toBe("Austin");
    const [url, init] = fetchStub.mock.calls[0]!;
    expect(url).toContain("q=Austin%2C+TX");
    expect(init.headers["User-Agent"]).toMatch(/^ScoutDiscovery\/1\.0/);
  });

  it("throws a provider error on HTTP failures", async () => {
    const fetchStub = vi.fn().mockResolvedValue(new Response("busy", { status: 503 }));
    await expect(geocodeLocation("Austin", fetchStub)).rejects.toBeInstanceOf(ProviderError);
  });
});
