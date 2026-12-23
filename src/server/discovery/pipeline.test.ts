import { describe, expect, it, vi } from "vitest";
import type { ContextDevClient } from "@/server/providers/context-dev";
import mapsFixture from "./__fixtures__/context-dev-google-maps.json";
import nominatimFixture from "./__fixtures__/nominatim-search.json";
import overpassFixture from "./__fixtures__/overpass.json";
import searchFixture from "./__fixtures__/context-dev-search.json";
import { DiscoveryError, type DiscoveryDeps, discoverBusinesses } from "./pipeline";
import { parseNominatim } from "./providers/nominatim";

const query = { niche: "Plumbers", location: "Austin, TX", radiusKm: 25 };

function deps(overrides: Partial<DiscoveryDeps> = {}) {
  const scrape = vi.fn().mockResolvedValue(mapsFixture);
  const search = vi.fn().mockResolvedValue(searchFixture);
  const steps: string[] = [];
  const base: DiscoveryDeps = {
    step: async (id, fn) => {
      steps.push(id);
      return fn();
    },
    geocode: vi.fn().mockResolvedValue(parseNominatim(nominatimFixture)),
    contextDev: { web: { scrape }, search } as unknown as ContextDevClient,
    overpass: vi.fn().mockResolvedValue(overpassFixture),
    onProgress: vi.fn().mockResolvedValue(undefined),
    onCost: vi.fn().mockResolvedValue(undefined),
  };
  return { deps: { ...base, ...overrides }, steps, scrape, search };
}

describe("discoverBusinesses", () => {
  it("combines Maps and web search, deduped and within the radius", async () => {
    const { deps: d, steps } = deps();
    const result = await discoverBusinesses(query, d);

    const domains = result.businesses.flatMap((b) => (b.domain ? [b.domain] : []));
    expect(new Set(domains).size).toBe(domains.length);
    expect(result.businesses.map((b) => b.name)).not.toContain("Peanut Plumbing, LLC");
    expect(result.location.city).toBe("Austin");
    expect(result.warnings).toEqual([]);
    // With places that have no website counted, the Maps sample has 10 in range, so OSM is skipped.
    expect(steps).toEqual(["geocode", "maps-listings", "web-search"]);
    expect(result.sourceCounts.maps).toBeGreaterThan(0);
    expect(result.sourceCounts.search).toBeGreaterThan(0);
  });

  it("records the credits each paid call used", async () => {
    const { deps: d } = deps();
    await discoverBusinesses(query, d);
    expect(d.onCost).toHaveBeenCalledWith("google_maps_listing", 1);
    expect(d.onCost).toHaveBeenCalledWith("web_search", 2);
  });

  it("reports progress in increasing order", async () => {
    const { deps: d } = deps();
    await discoverBusinesses(query, d);
    const values = vi.mocked(d.onProgress).mock.calls.map(([p]) => p);
    expect(values).toEqual([...values].sort((a, b) => a - b));
  });

  it("falls back to OpenStreetMap when Maps finds too few businesses", async () => {
    const { deps: d, steps } = deps();
    vi.mocked(d.contextDev!.web.scrape).mockResolvedValue({
      parsed: { requested: true, success: true, data: { results: [] } },
    } as never);
    const result = await discoverBusinesses(query, d);
    expect(steps).toContain("openstreetmap");
    expect(result.businesses.some((b) => b.via === "osm")).toBe(true);
  });

  it("skips OpenStreetMap when Maps finds enough businesses", async () => {
    const plenty = Array.from({ length: 12 }, (_, i) => ({
      place_id: `p${i}`,
      name: `Biz ${i}`,
      website: `https://biz${i}.com`,
      latitude: 30.27,
      longitude: -97.74,
    }));
    const { deps: d, steps } = deps();
    vi.mocked(d.contextDev!.web.scrape).mockResolvedValue({
      parsed: { requested: true, success: true, data: { results: plenty } },
    } as never);
    await discoverBusinesses(query, d);
    expect(steps).not.toContain("openstreetmap");
    expect(d.overpass).not.toHaveBeenCalled();
  });

  it("uses only OpenStreetMap when Context.dev is not configured", async () => {
    const { deps: d, steps } = deps({ contextDev: null });
    const result = await discoverBusinesses(query, d);
    expect(steps).toEqual(["geocode", "openstreetmap"]);
    expect(result.businesses.every((b) => b.source === "osm")).toBe(true);
    expect(d.onCost).not.toHaveBeenCalled();
  });

  it("keeps going when one source fails and reports a warning", async () => {
    const { deps: d } = deps();
    vi.mocked(d.contextDev!.search).mockRejectedValue(new Error("timeout"));
    const result = await discoverBusinesses(query, d);
    expect(result.warnings).toEqual(["Web search: timeout"]);
    expect(result.businesses.length).toBeGreaterThan(0);
  });

  it("fails with a friendly message when the location is unknown", async () => {
    const { deps: d } = deps({ geocode: vi.fn().mockResolvedValue(null) });
    await expect(discoverBusinesses(query, d)).rejects.toThrow(DiscoveryError);
    await expect(discoverBusinesses(query, d)).rejects.toThrow(/couldn't find "Austin, TX"/);
  });

  it("fails when every source fails", async () => {
    const { deps: d } = deps({ overpass: vi.fn().mockRejectedValue(new Error("down")) });
    vi.mocked(d.contextDev!.web.scrape).mockRejectedValue(new Error("down"));
    vi.mocked(d.contextDev!.search).mockRejectedValue(new Error("down"));
    await expect(discoverBusinesses(query, d)).rejects.toThrow(/not responding/);
  });

  it("caps results at the maximum", async () => {
    const many = Array.from({ length: 150 }, (_, i) => ({
      place_id: `p${i}`,
      name: `Biz ${i}`,
      website: `https://biz${i}.com`,
      latitude: 30.27,
      longitude: -97.74,
    }));
    const { deps: d } = deps();
    vi.mocked(d.contextDev!.web.scrape).mockResolvedValue({
      parsed: { requested: true, success: true, data: { results: many } },
    } as never);
    const result = await discoverBusinesses(query, d);
    expect(result.businesses).toHaveLength(100);
  });

  it("skips the web search when Maps fills every slot", async () => {
    const many = Array.from({ length: 120 }, (_, i) => ({
      place_id: `p${i}`,
      name: `Biz ${i}`,
      website: `https://biz${i}.com`,
      latitude: 30.27,
      longitude: -97.74,
    }));
    const { deps: d, steps, search } = deps();
    vi.mocked(d.contextDev!.web.scrape).mockResolvedValue({
      parsed: { requested: true, success: true, data: { results: many } },
    } as never);
    await discoverBusinesses(query, d);
    expect(steps).toEqual(["geocode", "maps-listings"]);
    expect(search).not.toHaveBeenCalled();
    expect(d.onCost).not.toHaveBeenCalledWith("web_search", expect.anything());
  });

  it("keeps only maxResults businesses and skips paid lookups it no longer needs", async () => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      place_id: `p${i}`,
      name: `Biz ${i}`,
      website: `https://biz${i}.com`,
      latitude: 30.27,
      longitude: -97.74,
    }));
    const { deps: d, steps, search } = deps({ maxResults: 5 });
    vi.mocked(d.contextDev!.web.scrape).mockResolvedValue({
      parsed: { requested: true, success: true, data: { results: many } },
    } as never);
    const result = await discoverBusinesses(query, d);
    expect(result.businesses).toHaveLength(5);
    expect(steps).toEqual(["geocode", "maps-listings"]);
    expect(search).not.toHaveBeenCalled();
  });

  it("never keeps more than MAX_RESULTS, whatever maxResults says", async () => {
    const many = Array.from({ length: 150 }, (_, i) => ({
      place_id: `p${i}`,
      name: `Biz ${i}`,
      website: `https://biz${i}.com`,
      latitude: 30.27,
      longitude: -97.74,
    }));
    const { deps: d } = deps({ maxResults: 500 });
    vi.mocked(d.contextDev!.web.scrape).mockResolvedValue({
      parsed: { requested: true, success: true, data: { results: many } },
    } as never);
    const result = await discoverBusinesses(query, d);
    expect(result.businesses).toHaveLength(100);
  });
});
