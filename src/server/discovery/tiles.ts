import { type BBox, type LatLng, bboxAround, bboxSizeKm, distanceKm, kmPerDegreeLng } from "@/lib/geo";
import type { GeocodedLocation, PlaceKind } from "./types";

/** One cell of a search area's grid. `index` is its place in the nearest-first order. */
export type Tile = BBox & { index: number };

/** Areas this small are searched in one piece. */
export const SINGLE_TILE_KM = 12;
/** Tiles are kept between these sizes: small enough for Overpass, big enough to finish. */
export const MIN_TILE_KM = 6;
export const MAX_TILE_KM = 40;
/** A grid aims for about this many tiles across its longer side. */
const TILES_ACROSS = 8;

/** When "whole area" is picked but the geocoder gave no outline, how far to reach. */
const FALLBACK_RADIUS_KM: Record<PlaceKind, number> = { place: 15, region: 80, country: 300 };

/**
 * The box a search covers: the circle around the place for a radius search,
 * or the place's own outline for a whole area search (radius 0).
 */
export function searchArea(location: GeocodedLocation, radiusKm: number): BBox {
  if (radiusKm > 0) return bboxAround(location, radiusKm);
  return location.bbox ?? bboxAround(location, FALLBACK_RADIUS_KM[location.kind]);
}

/** Tile size for an area: one tile for a neighbourhood, a grid for a city, coarser for a country. */
export function chooseTileKm(area: BBox): number {
  const { widthKm, heightKm } = bboxSizeKm(area);
  const side = Math.max(widthKm, heightKm);
  if (side <= SINGLE_TILE_KM) return Math.max(side, 1);
  return Math.min(MAX_TILE_KM, Math.max(MIN_TILE_KM, side / TILES_ACROSS));
}

const round = (value: number) => Math.round(value * 1e6) / 1e6;

/**
 * Splits an area into a grid of tiles about `tileKm` across, ordered by how
 * close each tile's middle is to `center`, so the first tiles searched are
 * the ones the user cares about most. Ties keep reading order, so the plan
 * is the same every time.
 */
export function planTiles(area: BBox, center: LatLng, tileKm: number): Tile[] {
  const { widthKm, heightKm } = bboxSizeKm(area);
  const cols = Math.max(1, Math.ceil(widthKm / tileKm - 1e-9));
  const rows = Math.max(1, Math.ceil(heightKm / tileKm - 1e-9));
  const latStep = (area.north - area.south) / rows;
  const lngStep = (area.east - area.west) / cols;

  const cells: (BBox & { distance: number; order: number })[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const south = area.south + row * latStep;
      const west = area.west + col * lngStep;
      const cell = {
        south: round(south),
        west: round(west),
        north: round(row === rows - 1 ? area.north : south + latStep),
        east: round(col === cols - 1 ? area.east : west + lngStep),
      };
      const middle = { lat: (cell.south + cell.north) / 2, lng: (cell.west + cell.east) / 2 };
      cells.push({ ...cell, distance: distanceKm(center, middle), order: row * cols + col });
    }
  }
  return cells
    .sort((a, b) => a.distance - b.distance || a.order - b.order)
    .map(({ south, west, north, east }, index) => ({ south, west, north, east, index }));
}

/** Rough area of one tile in square kilometres, for progress messages. */
export function tileAreaKm2(tile: BBox): number {
  const midLat = (tile.south + tile.north) / 2;
  return Math.abs(tile.north - tile.south) * 111.32 * Math.abs(tile.east - tile.west) * kmPerDegreeLng(midLat);
}
