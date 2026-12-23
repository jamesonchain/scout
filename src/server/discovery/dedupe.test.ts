import { describe, expect, it } from "vitest";
import { distanceKm } from "@/lib/geo";
import mapsFixture from "./__fixtures__/context-dev-google-maps.json";
import overpassFixture from "./__fixtures__/overpass.json";
import searchFixture from "./__fixtures__/context-dev-search.json";
import { dedupeBusinesses, filterByRadius } from "./dedupe";
import { normalizeGooglePlaces } from "./normalize/google-maps";
import { normalizeOverpassElements } from "./normalize/overpass";
import { normalizeSearchResults } from "./normalize/search";
import type { DiscoveredBusiness } from "./types";

const austin = { lat: 30.2711286, lng: -97.7436995 };
const maps = normalizeGooglePlaces(mapsFixture.parsed.data);
const osm = normalizeOverpassElements(overpassFixture);
const search = normalizeSearchResults(searchFixture);

function business(overrides: Partial<DiscoveredBusiness>): DiscoveredBusiness {
  return {
    name: "Acme",
    domain: "acme.com",
    website: "https://acme.com",
    phone: null,
    email: null,
    address: null,
    city: null,
    region: null,
    postalCode: null,
    country: null,
    latitude: null,
    longitude: null,
    category: null,
    rating: null,
    reviewCount: null,
    source: "context_dev",
    sourceId: "x",
    via: "maps",
    raw: {},
    ...overrides,
  };
}

describe("filterByRadius", () => {
  it("drops far away listings but keeps ones without coordinates", () => {
    const kept = filterByRadius([...maps, ...search], austin, 25);
    const names = kept.map((b) => b.name);
    expect(names).not.toContain("Peanut Plumbing, LLC");
    expect(names).not.toContain("PlumbAZING");
    expect(kept.filter((b) => b.via === "search")).toHaveLength(search.length);
  });
});

describe("dedupeBusinesses", () => {
  const all = dedupeBusinesses(filterByRadius([...maps, ...osm, ...search], austin, 25), austin);

  it("keeps one business per domain", () => {
    const domains = all.flatMap((b) => (b.domain ? [b.domain] : []));
    expect(new Set(domains).size).toBe(domains.length);
  });

  it("merges a listing without a website into the same business with one", () => {
    const merged = dedupeBusinesses(
      [
        business({ name: "Smile Studio", domain: null, website: null, phone: "+1 512 555 0100", via: "osm", socials: [{ type: "instagram", url: "https://instagram.com/smile" }] }),
        business({ name: "Smile Studio LLC", domain: "smile.com", website: "https://smile.com", phone: "512-555-0100", via: "maps" }),
      ],
      austin,
    );
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ domain: "smile.com", website: "https://smile.com", socials: [{ type: "instagram" }] });
  });

  it("keeps same-name businesses without websites apart when nothing else matches", () => {
    const merged = dedupeBusinesses(
      [
        business({ name: "Mama Put", domain: null, website: null, address: "1 Allen Avenue" }),
        business({ name: "Mama Put", domain: null, website: null, address: "22 Awolowo Road" }),
      ],
      austin,
    );
    expect(merged).toHaveLength(2);
  });

  it("prefers the Maps record and notes the other sources", () => {
    const economy = all.find((b) => b.domain === "plumbersthatcare.com");
    expect(economy).toMatchObject({ via: "maps", source: "context_dev" });
    expect(economy?.raw.alsoFoundVia).toEqual(expect.arrayContaining(["osm", "search"]));
  });

  it("fills empty fields from other sources", () => {
    const economy = all.find((b) => b.domain === "plumbersthatcare.com");
    expect(economy?.phone).not.toBeNull();
    const merged = dedupeBusinesses(
      [business({ via: "maps", email: null }), business({ via: "osm", email: "hi@acme.com", phone: "555" })],
      austin,
    );
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ via: "maps", email: "hi@acme.com", phone: "555" });
  });

  it("picks the nearest location of a multi location brand", () => {
    const merged = dedupeBusinesses(
      [
        business({ name: "Acme North", latitude: 30.5, longitude: -97.7 }),
        business({ name: "Acme Downtown", latitude: 30.27, longitude: -97.74 }),
      ],
      austin,
    );
    expect(merged[0]?.name).toBe("Acme Downtown");
  });

  it("orders by distance with unlocated businesses last", () => {
    const located = all.filter((b) => b.latitude !== null);
    const distances = located.map((b) => distanceKm(austin, { lat: b.latitude!, lng: b.longitude! }));
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
    expect(all.at(-1)?.latitude).toBeNull();
  });
});
