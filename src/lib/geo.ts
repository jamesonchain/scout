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
