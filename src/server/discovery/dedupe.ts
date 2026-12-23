import { type LatLng, distanceKm, isWithinRadius } from "@/lib/geo";
import { groupSameBusinesses } from "./identity";
import type { DiscoveredBusiness } from "./types";

/** Richer sources first: Places and Maps have ratings and coordinates, search has neither. */
const VIA_RANK: Record<DiscoveredBusiness["via"], number> = { places: 0, maps: 1, osm: 2, search: 3 };

const FILLABLE = [
  "domain",
  "website",
  "phone",
  "email",
  "address",
  "city",
  "region",
  "postalCode",
  "country",
  "countryCode",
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
 * One record per business: listings with the same website, or the same name
 * with the same phone, address or spot, are merged. The best record wins
 * (Maps over OSM over search, then the location nearest the search center
 * for multi location brands); its empty fields, including a missing
 * website, are filled from the others, and socials are combined. Results
 * are ordered by distance, with businesses that have no location last.
 */
export function dedupeBusinesses(businesses: DiscoveredBusiness[], center: LatLng | null): DiscoveredBusiness[] {
  const merged: DiscoveredBusiness[] = [];
  for (const group of groupSameBusinesses(businesses)) {
    const ranked = [...group].sort(
      (a, b) => VIA_RANK[a.via] - VIA_RANK[b.via] || distanceFrom(center, a) - distanceFrom(center, b),
    );
    const best = { ...ranked[0]! };
    for (const other of ranked.slice(1)) {
      for (const field of FILLABLE) {
        if ((best[field] ?? null) === null && (other[field] ?? null) !== null) {
          (best as Record<string, unknown>)[field] = other[field];
        }
      }
    }
    const socials = new Map<string, { type: string; url: string }>();
    for (const record of ranked) for (const social of record.socials ?? []) if (!socials.has(social.type)) socials.set(social.type, social);
    if (socials.size > 0) best.socials = [...socials.values()];
    if (ranked.length > 1) {
      best.raw = { ...best.raw, alsoFoundVia: [...new Set(ranked.slice(1).map((r) => r.via))] };
    }
    merged.push(best);
  }

  return merged.sort((a, b) => distanceFrom(center, a) - distanceFrom(center, b));
}
