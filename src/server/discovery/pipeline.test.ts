import { describe, expect, it, vi } from "vitest";
import mapsFixture from "./__fixtures__/context-dev-google-maps.json";
import placesFixture from "./__fixtures__/google-places-text-search.json";
import lagosFixture from "./__fixtures__/nominatim-lagos.json";
import manchesterFixture from "./__fixtures__/nominatim-manchester.json";
import nominatimFixture from "./__fixtures__/nominatim-search.json";
import lagosSalons from "./__fixtures__/overpass-lagos-salons.json";
import manchesterPlumbers from "./__fixtures__/overpass-manchester-plumbers.json";
import overpassFixture from "./__fixtures__/overpass.json";
import searchFixture from "./__fixtures__/context-dev-search.json";
import { isRelevantToNiche } from "./relevance";
import {
  DiscoveryError,
  type DiscoveryDeps,
  MAX_BATCHES_PER_PAGE,
  TILES_PER_BATCH,
  discoverBusinesses,
} from "./pipeline";
import { parseNominatim } from "./providers/nominatim";

const austin = parseNominatim(nominatimFixture)!;
const query = { niche: "Plumbers", location: "Austin, TX", radiusKm: 25 };

/** An Overpass answer with `count` named plumbers, each with a phone, packed around central Austin. */
function osmPlumbers(count: number) {
  return {
    elements: Array.from({ length: count }, (_, i) => ({
      type: "node",
      id: 1_000 + i,
      lat: 30.2649 + (i % 10) * 0.001,
      lon: -97.7474 + Math.floor(i / 10) * 0.001,
      tags: { name: `OSM Plumber ${i}`, craft: "plumber", phone: `+1 512 555 ${String(1000 + i)}` },
    })),
  };
}

function deps(overrides: Partial<DiscoveryDeps> = {}) {
  const steps: string[] = [];
  const base: DiscoveryDeps = {
    step: async (id, fn) => {
      steps.push(id);
      return fn();
    },
    geocode: vi.fn().mockResolvedValue(austin),
    overpass: vi.fn().mockResolvedValue(overpassFixture),
    mapsListing: vi.fn().mockResolvedValue({ data: mapsFixture.parsed.data, units: 1 }),
    webSearch: vi.fn().mockResolvedValue({ data: searchFixture, units: 2 }),
    places: null,
    onProgress: vi.fn().mockResolvedValue(undefined),
    onCost: vi.fn().mockResolvedValue(undefined),
  };
  return { deps: { ...base, ...overrides }, steps };
}

describe("discoverBusinesses", () => {
  it("searches the nearest tiles first, a few batches per page", async () => {
    const { deps: d, steps } = deps();
    const result = await discoverBusinesses(query, d);
    const perPage = TILES_PER_BATCH * MAX_BATCHES_PER_PAGE;
    expect(steps.slice(0, 4)).toEqual(["geocode", "tiles-0", "tiles-4", "tiles-8"]);
    expect(result.tilesDone).toBe(perPage);
    expect(result.tilesTotal).toBeGreaterThan(perPage);
    expect(d.overpass).toHaveBeenCalledTimes(MAX_BATCHES_PER_PAGE);
  });

  it("keeps businesses with and without websites, once each, inside the radius", async () => {
    const { deps: d } = deps();
    const result = await discoverBusinesses(query, d);
    const domains = result.businesses.flatMap((b) => (b.domain ? [b.domain] : []));
    expect(new Set(domains).size).toBe(domains.length);
    expect(result.businesses.some((b) => b.website === null)).toBe(true);
    expect(result.businesses.map((b) => b.name)).not.toContain("Peanut Plumbing, LLC");
  });

  it("keeps map listings outside the niche after the ones in it", async () => {
    const { deps: d } = deps();
    const result = await discoverBusinesses(query, d);
    const names = result.businesses.map((b) => b.name);
    const drainage = names.indexOf("The Austin Energetic Plumbers & Drain Cleaners");
    expect(drainage).toBeGreaterThan(-1);
    const relevant = result.businesses.filter((b) => isRelevantToNiche(b, query.niche));
    expect(names.slice(0, relevant.length)).toEqual(relevant.map((b) => b.name));
  });

  it("asks for map listings only where OpenStreetMap is thin", async () => {
    const dense = deps({ overpass: vi.fn().mockResolvedValue(osmPlumbers(200)) });
    await discoverBusinesses({ ...query, radiusKm: 2 }, dense.deps);
    expect(dense.deps.mapsListing).not.toHaveBeenCalled();

    const thin = deps({ overpass: vi.fn().mockResolvedValue({ elements: [] }) });
    await discoverBusinesses({ ...query, radiusKm: 2 }, thin.deps);
    expect(thin.deps.mapsListing).toHaveBeenCalledTimes(1);
  });

  it("stops early once a page is full", async () => {
    const { deps: d, steps } = deps({ overpass: vi.fn().mockResolvedValue(osmPlumbers(80)) });
    const result = await discoverBusinesses(query, d);
    expect(steps.filter((s) => s.startsWith("tiles-"))).toEqual(["tiles-0"]);
    expect(result.tilesDone).toBe(TILES_PER_BATCH);
  });

  it("carries on from where the last page stopped, on the same grid", async () => {
    const first = await discoverBusinesses(query, deps().deps);
    const { deps: d, steps } = deps();
    const second = await discoverBusinesses(query, d, { tilesDone: first.tilesDone, tileKm: first.tileKm });
    expect(steps).toContain(`tiles-${first.tilesDone}`);
    expect(steps).not.toContain("web-search");
    expect(second.tileKm).toBe(first.tileKm);
    expect(second.tilesDone).toBeGreaterThan(first.tilesDone);
  });

  it("records only the calls that were paid for", async () => {
    const { deps: d } = deps({ overpass: vi.fn().mockResolvedValue({ elements: [] }) });
    await discoverBusinesses({ ...query, radiusKm: 2 }, d);
    expect(d.onCost).toHaveBeenCalledWith({ provider: "context_dev", operation: "google_maps_listing", units: 1 });

    const cached = deps({
      overpass: vi.fn().mockResolvedValue({ elements: [] }),
      mapsListing: vi.fn().mockResolvedValue({ data: mapsFixture.parsed.data, units: 0 }),
      webSearch: vi.fn().mockResolvedValue({ data: searchFixture, units: 0 }),
    });
    await discoverBusinesses({ ...query, radiusKm: 2 }, cached.deps);
    expect(cached.deps.onCost).not.toHaveBeenCalled();
  });

  it("uses Google Places where it is turned on and OpenStreetMap is thin", async () => {
    const places = vi.fn().mockResolvedValue({ data: placesFixture, units: 1 });
    const { deps: d } = deps({
      geocode: vi.fn().mockResolvedValue(parseNominatim(manchesterFixture)),
      overpass: vi.fn().mockResolvedValue({ elements: [] }),
      mapsListing: null,
      webSearch: null,
      places,
    });
    const result = await discoverBusinesses({ niche: "Plumbers", location: "Manchester, UK", radiusKm: 6 }, d);
    expect(places).toHaveBeenCalled();
    expect(d.onCost).toHaveBeenCalledWith({ provider: "google_places", operation: "text_search", units: 1 });
    expect(result.businesses.map((b) => b.name)).toContain("Dave's Drains");
  });

  it("falls back to map listings in every batch where OpenStreetMap has almost nothing", async () => {
    // Recorded answers: Overpass knows no plumbers in Manchester and one name only salon in Lagos.
    for (const [geo, osm, niche, location] of [
      [manchesterFixture, manchesterPlumbers, "Plumbers", "Manchester, UK"],
      [lagosFixture, lagosSalons, "Salons", "Lagos, Nigeria"],
    ] as const) {
      const { deps: d } = deps({
        geocode: vi.fn().mockResolvedValue(parseNominatim(geo)),
        overpass: vi.fn().mockResolvedValue(osm),
        mapsListing: vi.fn().mockResolvedValue({ data: [], units: 1 }),
      });
      const result = await discoverBusinesses({ niche, location, radiusKm: 0 }, d);
      expect(d.mapsListing).toHaveBeenCalled();
      // A listing with a name and nothing to contact it by is not a lead.
      expect(result.businesses.map((b) => b.name)).not.toContain("Theolandbrian Beauty Place");
    }
  });

  it("searches the whole place when the radius is 0", async () => {
    const { deps: d } = deps();
    const result = await discoverBusinesses({ ...query, radiusKm: 0 }, d);
    expect(result.area).toEqual(austin.bbox);
    for (const b of result.businesses.filter((x) => x.latitude !== null)) {
      expect(b.latitude!).toBeGreaterThanOrEqual(austin.bbox!.south);
      expect(b.latitude!).toBeLessThanOrEqual(austin.bbox!.north);
    }
  });

  it("caps results for development", async () => {
    const { deps: d } = deps({ maxResults: 5 });
    const { businesses } = await discoverBusinesses(query, d);
    expect(businesses.filter((b) => isRelevantToNiche(b, query.niche))).toHaveLength(5);
    expect(businesses.length).toBeLessThanOrEqual(10);
  });

  it("reports progress in increasing order", async () => {
    const { deps: d } = deps();
    await discoverBusinesses(query, d);
    const values = vi.mocked(d.onProgress).mock.calls.map(([p]) => p);
    expect(values).toEqual([...values].sort((a, b) => a - b));
  });

  it("keeps going when one source fails", async () => {
    const { deps: d } = deps({ overpass: vi.fn().mockRejectedValue(new Error("busy")) });
    const result = await discoverBusinesses({ ...query, radiusKm: 2 }, d);
    expect(result.warnings).toContain("OpenStreetMap: busy");
    expect(result.businesses.length).toBeGreaterThan(0);
  });

  it("fails clearly when every source fails", async () => {
    const { deps: d } = deps({
      overpass: vi.fn().mockRejectedValue(new Error("busy")),
      mapsListing: vi.fn().mockRejectedValue(new Error("down")),
      webSearch: vi.fn().mockRejectedValue(new Error("down")),
    });
    await expect(discoverBusinesses({ ...query, radiusKm: 2 }, d)).rejects.toThrow(DiscoveryError);
  });

  it("fails clearly when the place cannot be found", async () => {
    const { deps: d } = deps({ geocode: vi.fn().mockResolvedValue(null) });
    await expect(discoverBusinesses(query, d)).rejects.toThrow(/couldn't find "Austin, TX"/);
  });

  it("searches a picked city on its own coordinates without geocoding the text", async () => {
    const geocode = vi.fn().mockResolvedValue(null);
    const { deps: d, steps } = deps({ geocode, overpass: vi.fn().mockResolvedValue(manchesterPlumbers) });
    const place = {
      lat: 53.48095,
      lng: -2.23743,
      label: "Manchester, England, United Kingdom",
      city: "Manchester",
      region: "England",
      country: "United Kingdom",
      countryCode: "GB",
      bbox: null,
      kind: "place" as const,
    };
    const result = await discoverBusinesses({ niche: "Plumbers", location: "man", radiusKm: 10, place }, d);
    expect(geocode).not.toHaveBeenCalled();
    expect(steps).not.toContain("geocode");
    expect(result.location).toEqual(place);
    // The area searched is the 10 km circle's box around Manchester, not Austin.
    expect(result.area.south).toBeLessThan(place.lat);
    expect(result.area.north).toBeGreaterThan(place.lat);
    expect(result.area.west).toBeLessThan(place.lng);
    expect(result.area.east).toBeGreaterThan(place.lng);
    expect(result.area.north - result.area.south).toBeCloseTo(20 / 111.32, 1);
  });
});
