import "server-only";
import { createHash } from "node:crypto";
import { UNIT_COSTS_MICRO_USD } from "@/config/costs";
import { env } from "@/env";
import { bboxSizeKm } from "@/lib/geo";
import { readCache, withCache, writeCache } from "@/server/cache/provider-cache";
import { getContextDev, recordContextDevCost } from "@/server/providers/context-dev";
import { consumeRateLimit } from "@/server/rate-limit";
import { recordCost } from "@/server/usage/record-cost";
import { GEOCODE_TTL_MS, geocodeWithPolicy } from "./geocode";
import type { DiscoveryDeps, SourceCost } from "./pipeline";
import { fetchMapsListings, searchBusinessWebsites } from "./providers/context-dev";
import { searchPlacesText } from "./providers/google-places";
import { geocodeLocation } from "./providers/nominatim";
import { queryOverpass } from "./providers/overpass";
import type { Tile } from "./tiles";
import type { GeocodedLocation } from "./types";

/** Business listings are reused for 14 days, like scans and contacts. */
export const SOURCE_CACHE_TTL_MS = 14 * 24 * 60 * 60 * 1000;

const hash = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 32);
const nicheKey = (niche: string) => niche.trim().toLowerCase().replace(/\s+/g, " ");
const tileKey = (tile: Tile) => [tile.south, tile.west, tile.north, tile.east].map((n) => n.toFixed(4)).join(",");
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** True when Google Places is turned on and has a key. */
export function isGooglePlacesEnabled(): boolean {
  return env.DISCOVERY_GOOGLE_PLACES === "true" && Boolean(env.GOOGLE_PLACES_API_KEY);
}

/**
 * The live data sources, each behind the shared cache: a place geocoded,
 * a tile searched or a listing read in the last 14 days (30 for places) is
 * answered from the cache and costs nothing. Units are only reported for
 * calls actually made, so usage costs show what was paid.
 */
export function liveDiscoveryServices(): Pick<DiscoveryDeps, "geocode" | "overpass" | "mapsListing" | "webSearch" | "places"> {
  const contextDev = getContextDev();
  const placesKey = isGooglePlacesEnabled() ? env.GOOGLE_PLACES_API_KEY! : null;

  return {
    geocode: (location) =>
      geocodeWithPolicy(location, {
        lookup: (q) => geocodeLocation(q),
        read: (key) => readCache<{ place: GeocodedLocation | null }>(key),
        write: (key, value) => writeCache(key, "nominatim", value, GEOCODE_TTL_MS),
        claimSlot: () => consumeRateLimit("nominatim", "global"),
        sleep,
      }),

    overpass: async (query) =>
      (await withCache(`overpass:${hash(query)}`, "overpass", SOURCE_CACHE_TTL_MS, () => queryOverpass(query))).value,

    mapsListing: contextDev
      ? async ({ niche, location, tile }) => {
          const { widthKm, heightKm } = bboxSizeKm(tile);
          const center = { lat: (tile.south + tile.north) / 2, lng: (tile.west + tile.east) / 2 };
          const { value, hit } = await withCache(
            `maps:${hash(`${nicheKey(niche)}|${tileKey(tile)}`)}`,
            "context_dev",
            SOURCE_CACHE_TTL_MS,
            () => fetchMapsListings(contextDev, { niche, location, center, radiusKm: Math.max(widthKm, heightKm) / 2 }),
          );
          return { data: value.data, units: hit ? 0 : value.credits };
        }
      : null,

    webSearch: contextDev
      ? async ({ niche, location }) => {
          const { value, hit } = await withCache(
            `web:${hash(`${nicheKey(niche)}|${nicheKey(location)}`)}`,
            "context_dev",
            SOURCE_CACHE_TTL_MS,
            () => searchBusinessWebsites(contextDev, { niche, location }),
          );
          return { data: value.data, units: hit ? 0 : value.credits };
        }
      : null,

    places: placesKey
      ? async ({ niche, tile }) => {
          const { value, hit } = await withCache(
            `places:${hash(`${nicheKey(niche)}|${tileKey(tile)}`)}`,
            "google_places",
            SOURCE_CACHE_TTL_MS,
            () => searchPlacesText({ query: niche, tile, apiKey: placesKey }),
          );
          return { data: value, units: hit ? 0 : 1 };
        }
      : null,
  };
}

/** Records a paid discovery call against the workspace and search. */
export async function recordDiscoveryCost(cost: SourceCost, ref: { workspaceId: string; searchId: string }) {
  if (cost.provider === "context_dev") {
    await recordContextDevCost({
      operation: cost.operation,
      credits: cost.units,
      workspaceId: ref.workspaceId,
      referenceType: "search",
      referenceId: ref.searchId,
    });
    return;
  }
  await recordCost({
    provider: "google_places",
    operation: cost.operation,
    unitCostMicroUsd: UNIT_COSTS_MICRO_USD.google_places.text_search,
    units: cost.units,
    workspaceId: ref.workspaceId,
    referenceType: "search",
    referenceId: ref.searchId,
  });
}
