import { describe, expect, it } from "vitest";
import { bboxContains, bboxSizeKm } from "@/lib/geo";
import { MAX_TILE_KM, MIN_TILE_KM, chooseTileKm, planTiles, searchArea } from "./tiles";
import type { GeocodedLocation } from "./types";

const austin: GeocodedLocation = {
  lat: 30.2649,
  lng: -97.7474,
  label: "Austin, Texas, United States",
  city: "Austin",
  region: "Texas",
  country: "United States",
  countryCode: "US",
  bbox: { south: 30.0985, north: 30.5166, west: -97.9368, east: -97.5605 },
  kind: "place",
};

describe("searchArea", () => {
  it("uses the circle for a radius search", () => {
    const { widthKm } = bboxSizeKm(searchArea(austin, 5));
    expect(widthKm).toBeCloseTo(10, 0);
  });

  it("uses the place's outline for a whole area search", () => {
    expect(searchArea(austin, 0)).toEqual(austin.bbox);
  });

  it("reaches further for a country without an outline", () => {
    const country = { ...austin, bbox: null, kind: "country" as const };
    expect(bboxSizeKm(searchArea(country, 0)).widthKm).toBeGreaterThan(500);
  });
});

describe("chooseTileKm", () => {
  it("searches a neighbourhood in one tile", () => {
    const small = searchArea(austin, 5);
    expect(planTiles(small, austin, chooseTileKm(small))).toHaveLength(1);
  });

  it("keeps tiles between the limits", () => {
    expect(chooseTileKm(searchArea(austin, 0))).toBeGreaterThanOrEqual(MIN_TILE_KM);
    const nigeria = { south: 4.27, north: 13.89, west: 2.67, east: 14.68 };
    expect(chooseTileKm(nigeria)).toBe(MAX_TILE_KM);
  });
});

describe("planTiles", () => {
  const area = searchArea(austin, 0);
  const tiles = planTiles(area, austin, chooseTileKm(area));

  it("splits a city into a grid", () => {
    expect(tiles.length).toBeGreaterThan(20);
    expect(tiles.map((t) => t.index)).toEqual(tiles.map((_, i) => i));
  });

  it("starts with the tile around the center", () => {
    expect(bboxContains(tiles[0]!, austin)).toBe(true);
  });

  it("covers the whole area with no gaps", () => {
    const corners = [
      { lat: area.south, lng: area.west },
      { lat: area.north, lng: area.east },
      { lat: area.south + 0.0001, lng: area.east - 0.0001 },
    ];
    for (const corner of corners) {
      expect(tiles.some((t) => bboxContains(t, corner))).toBe(true);
    }
    const total = tiles.reduce((sum, t) => sum + (t.north - t.south) * (t.east - t.west), 0);
    expect(total).toBeCloseTo((area.north - area.south) * (area.east - area.west), 6);
  });

  it("plans the same tiles every time", () => {
    expect(planTiles(area, austin, chooseTileKm(area))).toEqual(tiles);
  });
});
