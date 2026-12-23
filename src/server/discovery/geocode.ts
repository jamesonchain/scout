import type { GeocodedLocation } from "./types";

/** Places barely move: a geocoded answer is kept for 30 days. */
export const GEOCODE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** How many times to wait for a free geocoder slot before giving up. */
const MAX_WAITS = 8;

/** "  Austin,  TX " and "austin, tx" are the same question. */
export function geocodeCacheKey(location: string): string {
  return `nominatim:${location.trim().toLowerCase().replace(/\s+/g, " ")}`;
}

export type GeocodeDeps = {
  lookup: (location: string) => Promise<GeocodedLocation | null>;
  read: (key: string) => Promise<{ place: GeocodedLocation | null } | undefined>;
  write: (key: string, value: { place: GeocodedLocation | null }) => Promise<void>;
  /** Takes the one-per-second slot; says how long to wait when it is taken. */
  claimSlot: () => Promise<{ allowed: boolean; retryAfterSeconds: number }>;
  sleep: (ms: number) => Promise<void>;
};

/**
 * Geocodes within Nominatim's usage policy: answers are cached and shared
 * by every workspace, and Scout as a whole sends at most one request per
 * second. "Not found" is cached too, so a typo is not looked up again.
 */
export async function geocodeWithPolicy(location: string, deps: GeocodeDeps): Promise<GeocodedLocation | null> {
  const key = geocodeCacheKey(location);
  const cached = await deps.read(key);
  if (cached) return cached.place;

  for (let attempt = 0; attempt < MAX_WAITS; attempt++) {
    const slot = await deps.claimSlot();
    if (slot.allowed) {
      const place = await deps.lookup(location);
      await deps.write(key, { place });
      return place;
    }
    await deps.sleep(Math.max(250, slot.retryAfterSeconds * 1000));
  }
  throw new Error("The geocoder is busy");
}
