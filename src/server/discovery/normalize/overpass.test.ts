import { describe, expect, it } from "vitest";
import fixture from "../__fixtures__/overpass.json";
import { normalizeOverpassElements } from "./overpass";

describe("normalizeOverpassElements", () => {
  const results = normalizeOverpassElements(fixture);

  it("normalizes every element that has a name and a website, phone or address", () => {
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

  it("skips elements without a name or any way to reach them", () => {
    expect(
      normalizeOverpassElements({
        elements: [
          { type: "node", id: 1, lat: 0, lon: 0, tags: { website: "x.com" } },
          { type: "node", id: 2, lat: 0, lon: 0, tags: { name: "Social Co", website: "https://yelp.com/biz/social" } },
          { type: "node", id: 3, lat: 0, lon: 0, tags: { name: "No Site" } },
        ],
      }),
    ).toEqual([]);
  });

  it("keeps businesses without a website when they have a phone or address", () => {
    const [shop] = normalizeOverpassElements({
      elements: [
        {
          type: "node",
          id: 4,
          lat: 6.45,
          lon: 3.39,
          tags: { name: "Bola Beauty Salon", shop: "beauty", phone: "+234 801 234 5678", "addr:country": "ng" },
        },
      ],
    });
    expect(shop).toMatchObject({ name: "Bola Beauty Salon", domain: null, website: null, phone: "+234 801 234 5678", countryCode: "NG" });
  });

  it("reads social profiles, including a website that is really a profile", () => {
    const [shop] = normalizeOverpassElements({
      elements: [
        {
          type: "node",
          id: 5,
          lat: 0,
          lon: 0,
          tags: {
            name: "Glow Nails",
            website: "https://www.instagram.com/glownails/",
            "contact:facebook": "GlowNailsLagos",
            "contact:whatsapp": "+234 801 234 5678",
            "addr:street": "Allen Avenue",
          },
        },
      ],
    });
    expect(shop?.website).toBeNull();
    expect(shop?.socials).toEqual([
      { type: "instagram", url: "https://www.instagram.com/glownails" },
      { type: "facebook", url: "https://www.facebook.com/GlowNailsLagos" },
      { type: "whatsapp", url: "https://wa.me/2348012345678" },
    ]);
  });
  it("keeps the brand tag of a chain branch, and only when Wikidata knows the brand", () => {
    const [branch, local] = normalizeOverpassElements({
      elements: [
        { type: "node", id: 1, lat: 6.43, lon: 3.42, tags: { name: "KFC", brand: "KFC", "brand:wikidata": "Q524757", "addr:street": "Adeola Odeku Street" } },
        { type: "node", id: 2, lat: 6.43, lon: 3.42, tags: { name: "Mama Put", brand: "Mama Put", "addr:street": "Adeola Odeku Street" } },
      ],
    });
    expect(branch?.raw.brand).toBe("KFC");
    expect(local?.raw).not.toHaveProperty("brand");
  });

  it("keeps OpenStreetMap's opening hours, one rule a line, for a mockup", () => {
    const [shop] = normalizeOverpassElements({
      elements: [
        {
          type: "node",
          id: 1,
          lat: 6.5,
          lon: 3.3,
          tags: { name: "Corner Bakery", phone: "+234 803 000 0000", opening_hours: "Mo-Fr 08:00-18:00; Sa 09:00-14:00" },
        },
      ],
    });
    expect(shop.raw.hours).toEqual(["Mo-Fr 08:00-18:00", "Sa 09:00-14:00"]);
  });
});
