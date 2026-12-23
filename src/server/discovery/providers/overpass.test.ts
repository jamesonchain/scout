import { describe, expect, it, vi } from "vitest";
import fixture from "../__fixtures__/overpass.json";
import { ProviderError } from "./http";
import { OVERPASS_ENDPOINTS, buildTileQuery, queryOverpass } from "./overpass";

describe("buildTileQuery", () => {
  const tiles = [
    { south: 53.47, west: -2.25, north: 53.5, east: -2.2 },
    { south: 53.5, west: -2.25, north: 53.53, east: -2.2 },
  ];

  it("asks for named businesses in every tile, website or not", () => {
    const query = buildTileQuery("Plumbers", tiles);
    expect(query).toContain('nwr["craft"="plumber"]["name"](53.470000,-2.250000,53.500000,-2.200000);');
    expect(query).toContain('nwr["craft"="plumber"]["name"](53.500000,-2.250000,53.530000,-2.200000);');
    expect(query).not.toContain("website");
    expect(query).toMatch(/^\[out:json\]\[timeout:40\];/);
    expect(query).toMatch(/out center tags 500;$/);
  });

  it("repeats each tag of a multi tag niche per tile", () => {
    const query = buildTileQuery("Salons", tiles);
    expect(query.match(/\["shop"="hairdresser"\]/g)).toHaveLength(2);
    expect(query.match(/\["shop"="beauty"\]/g)).toHaveLength(2);
  });

  it("falls back to a name match and escapes user text", () => {
    expect(buildTileQuery("Escape rooms", tiles.slice(0, 1))).toContain('nwr["name"~"escape room",i](');
    expect(buildTileQuery('Bad"]; out; ("x', tiles.slice(0, 1))).toContain(String.raw`["name"~"bad\"\\]; out; \\(\"x",i]`);
  });
});

describe("queryOverpass", () => {
  it("returns the first JSON response", async () => {
    const fetchStub = vi.fn().mockResolvedValue(Response.json(fixture));
    await expect(queryOverpass("q", fetchStub)).resolves.toEqual(fixture);
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });

  it("falls through broken endpoints", async () => {
    const fetchStub = vi
      .fn()
      .mockResolvedValueOnce(new Response("<html>runtime error</html>", { headers: { "content-type": "text/html" } }))
      .mockResolvedValueOnce(new Response("not found", { status: 404 }))
      .mockResolvedValueOnce(Response.json(fixture));
    await expect(queryOverpass("q", { fetchImpl: fetchStub })).resolves.toEqual(fixture);
    expect(fetchStub.mock.calls.map(([url]) => url)).toEqual(OVERPASS_ENDPOINTS.slice(0, 3));
  });

  it("backs off and retries a busy endpoint before moving on", async () => {
    const sleep = vi.fn().mockResolvedValue(undefined);
    const fetchStub = vi
      .fn()
      .mockResolvedValueOnce(new Response("at capacity", { status: 502 }))
      .mockResolvedValueOnce(new Response("at capacity", { status: 429 }))
      .mockResolvedValueOnce(Response.json(fixture));
    await expect(queryOverpass("q", { fetchImpl: fetchStub, sleep })).resolves.toEqual(fixture);
    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([1000, 2000]);
    expect(new Set(fetchStub.mock.calls.map(([url]) => url))).toEqual(new Set([OVERPASS_ENDPOINTS[0]]));
  });

  it("stops retrying when the time budget runs out", async () => {
    let clock = 0;
    const sleep = vi.fn(async (ms: number) => {
      clock += ms;
    });
    const fetchStub = vi.fn(async () => {
      clock += 4_000;
      return new Response("busy", { status: 504 });
    });
    await expect(queryOverpass("q", { fetchImpl: fetchStub, sleep, budgetMs: 10_000, now: () => clock })).rejects.toBeInstanceOf(ProviderError);
    expect(clock).toBeLessThanOrEqual(10_000 + 4_000);
  });

  it("throws a provider error when every endpoint fails", async () => {
    const fetchStub = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    await expect(queryOverpass("q", fetchStub)).rejects.toBeInstanceOf(ProviderError);
  });
});
