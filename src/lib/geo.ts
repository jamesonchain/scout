export type LatLng = { lat: number; lng: number };

const EARTH_RADIUS_KM = 6371;

const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great circle distance between two points, in kilometres. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Google Maps zoom level whose visible area roughly covers a radius:
 * 5 km → 13, 10 km → 12, 25 km → 11, 50 km → 10.
 */
export function zoomForRadiusKm(radiusKm: number): number {
  const zoom = Math.round(14 - Math.log2(Math.max(radiusKm, 1) / 2.5));
  return Math.min(16, Math.max(8, zoom));
}

/**
 * True if `point` is within `radiusKm` of `center`, with a small tolerance
 * because listing coordinates are often approximate.
 */
export function isWithinRadius(center: LatLng, point: LatLng, radiusKm: number, tolerance = 0.1): boolean {
  return distanceKm(center, point) <= radiusKm * (1 + tolerance);
}

/** A latitude and longitude box: south and north latitudes, west and east longitudes. */
export type BBox = { south: number; west: number; north: number; east: number };

const KM_PER_DEGREE_LAT = 111.32;

/** Kilometres per degree of longitude at a latitude (never zero, even at the poles). */
export function kmPerDegreeLng(lat: number): number {
  return Math.max(KM_PER_DEGREE_LAT * Math.cos(toRad(lat)), 0.01);
}

/** The square box that just contains a circle. */
export function bboxAround(center: LatLng, radiusKm: number): BBox {
  const dLat = radiusKm / KM_PER_DEGREE_LAT;
  const dLng = radiusKm / kmPerDegreeLng(center.lat);
  return {
    south: Math.max(-90, center.lat - dLat),
    north: Math.min(90, center.lat + dLat),
    west: Math.max(-180, center.lng - dLng),
    east: Math.min(180, center.lng + dLng),
  };
}

/** Width and height of a box in kilometres, measured at its middle latitude. */
export function bboxSizeKm(box: BBox): { widthKm: number; heightKm: number } {
  const midLat = (box.south + box.north) / 2;
  return {
    widthKm: Math.abs(box.east - box.west) * kmPerDegreeLng(midLat),
    heightKm: Math.abs(box.north - box.south) * KM_PER_DEGREE_LAT,
  };
}

/** True if the point lies inside the box, edges included. */
export function bboxContains(box: BBox, point: LatLng): boolean {
  return point.lat >= box.south && point.lat <= box.north && point.lng >= box.west && point.lng <= box.east;
}
