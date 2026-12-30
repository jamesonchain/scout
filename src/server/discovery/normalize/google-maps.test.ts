import { describe, expect, it } from "vitest";
import fixture from "../__fixtures__/context-dev-google-maps.json";
import { normalizeGooglePlaces } from "./google-maps";

const results = normalizeGooglePlaces(fixture.parsed.data);

describe("normalizeGooglePlaces", () => {
  it("keeps places without a website when they list a phone or address", () => {
    expect(fixture.parsed.data.results).toHaveLength(13);
    expect(results).toHaveLength(13);
    expect(results.filter((b) => b.website === null)).toHaveLength(2);
    expect(results.filter((b) => b.website).every((b) => b.website?.startsWith("http"))).toBe(true);
  });

  it("reads a social profile listed as the website as that profile", () => {
    const [place] = normalizeGooglePlaces({
      results: [{ place_id: "p1", name: "Glow Nails", website: "https://instagram.com/glownails", google_phone: "0801 234 5678" }],
    });
    expect(place).toMatchObject({ website: null, domain: null, socials: [{ type: "instagram", url: "https://instagram.com/glownails" }] });
  });

  it("drops places with no website, phone or address", () => {
    expect(normalizeGooglePlaces({ results: [{ place_id: "p2", name: "Ghost Co" }] })).toEqual([]);
  });

  it("normalizes the first place", () => {
    expect(results[0]).toMatchObject({
      name: "Radiant Plumbing, Air Conditioning, & Electrical",
      domain: "radiantplumbing.com",
      website: "https://radiantplumbing.com/austin/",
      phone: "(512) 690-4935",
      address: "901 Reinli St, Austin, TX 78751",
      city: "Austin",
      region: "Texas",
      postalCode: "78751",
      country: "US",
      category: "Plumber",
      rating: 4.8,
      reviewCount: 18407,
      source: "context_dev",
      sourceId: "ChIJgaWi-H21RIYRSO43JeIAhSY",
      via: "maps",
    });
    expect(results[0]?.latitude).toBeCloseTo(30.3195, 3);
  });

  it("drops tracking parameters from websites", () => {
    expect(results.some((b) => b.website?.includes("utm_"))).toBe(false);
  });

  it("drops directory and social websites", () => {
    const listed = normalizeGooglePlaces({
      results: [
        { place_id: "a", name: "Facebook Only Plumbing", website: "https://facebook.com/fop" },
        { place_id: "b", name: "Real Site Plumbing", website: "realsite.com" },
      ],
    });
    expect(listed.map((b) => b.domain)).toEqual(["realsite.com"]);
  });

  it("skips malformed places instead of failing the batch", () => {
    const listed = normalizeGooglePlaces({
      results: [{ name: "No id" }, null, { place_id: "c", name: "Ok Co", website: "ok.com", rating: "bad" }],
    });
    expect(listed).toHaveLength(1);
    expect(listed[0]?.rating).toBeNull();
  });

  it("returns nothing for an unexpected payload", () => {
    expect(normalizeGooglePlaces({ nope: true })).toEqual([]);
    expect(normalizeGooglePlaces(null)).toEqual([]);
  });
});

describe("normalizeGooglePlaces: facts for a mockup", () => {
  it("keeps the listing's hours and https photo", () => {
    const [place] = normalizeGooglePlaces({
      results: [
        {
          place_id: "p3",
          name: "Sweet Spot",
          google_phone: "0801 234 5678",
          google_hours: [
            { day: "Monday", times: ["9 AM to 5 PM"] },
            { day: "Tuesday", times: ["9 AM to 12 PM", "2 PM to 6 PM"] },
          ],
          google_image: "https://lh3.googleusercontent.com/p/abc.jpg",
        },
      ],
    });
    expect(place.raw.hours).toEqual(["Monday: 9 AM to 5 PM", "Tuesday: 9 AM to 12 PM, 2 PM to 6 PM"]);
    expect(place.raw.photo).toBe("https://lh3.googleusercontent.com/p/abc.jpg");
  });

  it("skips a photo that isn't https, and malformed hours", () => {
    const [place] = normalizeGooglePlaces({
      results: [{ place_id: "p4", name: "Plain Co", google_phone: "0801 234 5678", google_hours: "always", google_image: "http://x.example/p.jpg" }],
    });
    expect(place.raw.hours).toBeUndefined();
    expect(place.raw.photo).toBeUndefined();
  });
});
