import { type LatLng, distanceKm, isWithinRadius } from "@/lib/geo";
import type { DiscoveredBusiness } from "./types";

/** Richer sources first: Maps has ratings and coordinates, search has neither. */
const VIA_RANK: Record<DiscoveredBusiness["via"], number> = { maps: 0, osm: 1, search: 2 };

const FILLABLE = [
  "phone",
  "email",
  "address",
  "city",
  "region",
  "postalCode",
  "country",
  "latitude",
  "longitude",
  "category",
  "rating",
  "reviewCount",
] as const satisfies ReadonlyArray<keyof DiscoveredBusiness>;

function distanceFrom(center: LatLng | null, b: DiscoveredBusiness): number {
  if (!center || b.latitude === null || b.longitude === null) return Number.POSITIVE_INFINITY;
  return distanceKm(center, { lat: b.latitude, lng: b.longitude });
}

/**
 * Drops businesses whose coordinates fall outside the search radius.
 * Businesses without coordinates (web search results) are kept.
 */
export function filterByRadius(
  businesses: DiscoveredBusiness[],
  center: LatLng,
  radiusKm: number,
): DiscoveredBusiness[] {
  return businesses.filter(
    (b) =>
      b.latitude === null ||
      b.longitude === null ||
      isWithinRadius(center, { lat: b.latitude, lng: b.longitude }, radiusKm),
  );
}

/**
 * One business per domain. The best record wins (Maps over OSM over search,
 * then the location nearest the search center for multi location brands);
 * its empty fields are filled from the other records. Results are ordered by
 * distance, with businesses that have no location last.
 */
export function dedupeByDomain(businesses: DiscoveredBusiness[], center: LatLng | null): DiscoveredBusiness[] {
  const groups = new Map<string, DiscoveredBusiness[]>();
  for (const b of businesses) {
    const group = groups.get(b.domain);
    if (group) group.push(b);
    else groups.set(b.domain, [b]);
  }

  const merged: DiscoveredBusiness[] = [];
  for (const group of groups.values()) {
    const ranked = [...group].sort(
      (a, b) => VIA_RANK[a.via] - VIA_RANK[b.via] || distanceFrom(center, a) - distanceFrom(center, b),
    );
    const best = { ...ranked[0]! };
    for (const other of ranked.slice(1)) {
      for (const field of FILLABLE) {
        if (best[field] === null && other[field] !== null) {
          (best as Record<string, unknown>)[field] = other[field];
        }
      }
    }
    if (ranked.length > 1) {
      best.raw = { ...best.raw, alsoFoundVia: [...new Set(ranked.slice(1).map((r) => r.via))] };
    }
    merged.push(best);
  }

  return merged.sort((a, b) => distanceFrom(center, a) - distanceFrom(center, b));
}
