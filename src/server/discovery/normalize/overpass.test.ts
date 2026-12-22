import { describe, expect, it } from "vitest";
import fixture from "../__fixtures__/overpass.json";
import { normalizeOverpassElements } from "./overpass";

describe("normalizeOverpassElements", () => {
  const results = normalizeOverpassElements(fixture);

  it("normalizes every element that has a name and website", () => {
    expect(results).toHaveLength(3);
  });

  it("maps OSM tags onto business fields", () => {
    expect(results[0]).toEqual(
      expect.objectContaining({
        name: "Economy Plumbing Services, LLC",
        domain: "plumbersthatcare.com",
        website: "https://www.plumbersthatcare.com",
        phone: "+1-512-580-7829",
        email: null,
        address: "701 Tillery Street, Unit 12",
        city: "Austin",
        region: "TX",
        postalCode: "78702",
        category: "Plumber",
        source: "osm",
        sourceId: "node/13167390159",
        via: "osm",
        latitude: 30.2605082,
        longitude: -97.7042739,
      }),
    );
  });

  it("reads emails when tagged", () => {
    expect(results[1]?.email).toBe("rob@mcdowdplumbing.com");
  });

  it("uses the center of ways and relations", () => {
    const [way] = normalizeOverpassElements({
      elements: [
        {
          type: "way",
          id: 9,
          center: { lat: 1, lon: 2 },
          tags: { name: "Big Shop", "contact:website": "bigshop.com", shop: "car_repair" },
        },
      ],
    });
    expect(way).toMatchObject({ latitude: 1, longitude: 2, sourceId: "way/9", category: "Car repair" });
  });

  it("skips elements without a name or own website", () => {
    expect(
      normalizeOverpassElements({
        elements: [
          { type: "node", id: 1, lat: 0, lon: 0, tags: { website: "x.com" } },
          { type: "node", id: 2, lat: 0, lon: 0, tags: { name: "Social Co", website: "https://instagram.com/social" } },
          { type: "node", id: 3, lat: 0, lon: 0, tags: { name: "No Site" } },
        ],
      }),
    ).toEqual([]);
  });
});
