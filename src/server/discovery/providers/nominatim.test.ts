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
    });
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
