import { describe, expect, it, vi } from "vitest";
import fixture from "../__fixtures__/overpass.json";
import { ProviderError } from "./http";
import { OVERPASS_ENDPOINTS, buildOverpassQuery, queryOverpass } from "./overpass";

const austin = { lat: 30.2711286, lng: -97.7436995 };

describe("buildOverpassQuery", () => {
  it("queries mapped tags with a website within the radius", () => {
    const query = buildOverpassQuery("Plumbers", austin, 10);
    expect(query).toContain('nwr["craft"="plumber"]["website"](around:10000,30.271129,-97.743700);');
    expect(query).toContain('nwr["craft"="plumber"]["contact:website"](around:10000,30.271129,-97.743700);');
    expect(query).toMatch(/^\[out:json\]\[timeout:25\];/);
    expect(query).toMatch(/out center tags 200;$/);
  });

  it("includes every tag of a multi tag niche", () => {
    const query = buildOverpassQuery("Dentists", austin, 5);
    expect(query).toContain('["amenity"="dentist"]');
    expect(query).toContain('["healthcare"="dentist"]');
  });

  it("falls back to a case insensitive name match", () => {
    expect(buildOverpassQuery("Escape rooms", austin, 5)).toContain('nwr["name"~"escape room",i]["website"]');
  });

  it("escapes user text so it cannot break out of the query", () => {
    const query = buildOverpassQuery('Bad"]; out; ("x', austin, 5);
    // Quotes become \" and regex metacharacters are escaped, then backslashes doubled.
    expect(query).toContain(String.raw`["name"~"bad\"\\]; out; \\(\"x",i]`);
  });
});

describe("queryOverpass", () => {
  it("returns the first JSON response", async () => {
    const fetchStub = vi.fn().mockResolvedValue(Response.json(fixture));
    await expect(queryOverpass("q", fetchStub)).resolves.toEqual(fixture);
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });

  it("falls through busy or broken endpoints", async () => {
    const fetchStub = vi
      .fn()
      .mockResolvedValueOnce(new Response("at capacity", { status: 504 }))
      .mockResolvedValueOnce(new Response("<html>runtime error</html>", { headers: { "content-type": "text/html" } }))
      .mockResolvedValueOnce(Response.json(fixture));
    await expect(queryOverpass("q", fetchStub)).resolves.toEqual(fixture);
    expect(fetchStub.mock.calls.map(([url]) => url)).toEqual([...OVERPASS_ENDPOINTS]);
  });

  it("throws a provider error when every endpoint fails", async () => {
    const fetchStub = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    await expect(queryOverpass("q", fetchStub)).rejects.toBeInstanceOf(ProviderError);
  });
});
