import type { ContextDevClient } from "@/server/providers/context-dev";
import { dedupeBusinesses, filterByRadius } from "./dedupe";
import { normalizeGooglePlaces } from "./normalize/google-maps";
import { normalizeOverpassElements } from "./normalize/overpass";
import { normalizeSearchResults } from "./normalize/search";
import { fetchMapsListings, searchBusinessWebsites } from "./providers/context-dev";
import { buildOverpassQuery } from "./providers/overpass";
import type { DiscoveredBusiness, DiscoveryQuery, GeocodedLocation } from "./types";

/** Most businesses one search keeps, nearest first. */
export const MAX_RESULTS = 100;

/** Below this many Maps results within the radius, OpenStreetMap is queried too. */
export const OSM_FALLBACK_THRESHOLD = 10;

/**
 * Runs a named unit of work. Inside Inngest this is `step.run`, which
 * memoizes results across retries; inline it simply calls `fn`.
 */
export type StepRunner = <T>(id: string, fn: () => Promise<T>) => Promise<T>;

export type DiscoveryDeps = {
  step: StepRunner;
  geocode: (location: string) => Promise<GeocodedLocation | null>;
  /** Null when Context.dev is not configured; discovery then uses OSM only. */
  contextDev: ContextDevClient | null;
  overpass: (query: string) => Promise<unknown>;
  onProgress: (progress: number, message: string) => Promise<void>;
  onCost: (operation: string, credits: number) => Promise<void>;
  /** Most businesses to keep; defaults to MAX_RESULTS. Lower in development to save credits. */
  maxResults?: number;
};

export type DiscoveryResult = {
  location: GeocodedLocation;
  businesses: DiscoveredBusiness[];
  sourceCounts: Record<string, number>;
  /** Sources that failed without failing the search. */
  warnings: string[];
};

/** A discovery failure with a message that is safe to show the user. */
export class DiscoveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DiscoveryError";
  }
}

const describe = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * Finds businesses with websites for a niche around a location:
 * geocode, Google Maps listings and web search through Context.dev, then
 * OpenStreetMap when Context.dev is missing or thin. Results are limited
 * to the radius and deduplicated by domain.
 */
export async function discoverBusinesses(query: DiscoveryQuery, deps: DiscoveryDeps): Promise<DiscoveryResult> {
  const { step } = deps;
  const maxResults = Math.min(deps.maxResults ?? MAX_RESULTS, MAX_RESULTS);
  const warnings: string[] = [];

  const location = await step("geocode", async () => {
    await deps.onProgress(5, `Finding ${query.location}`);
    return deps.geocode(query.location);
  });
  if (!location) {
    throw new DiscoveryError(`We couldn't find "${query.location}". Try a city and region, like "Austin, TX".`);
  }

  const maps = deps.contextDev
    ? await step("maps-listings", async () => {
        await deps.onProgress(20, "Reading Google Maps listings");
        try {
          const result = await fetchMapsListings(deps.contextDev!, { ...query, center: location });
          await deps.onCost("google_maps_listing", result.credits);
          return { businesses: normalizeGooglePlaces(result.data), error: null };
        } catch (error) {
          return { businesses: [], error: `Google Maps: ${describe(error)}` };
        }
      })
    : { businesses: [], error: null };
  if (maps.error) warnings.push(maps.error);

  // Web search fills gaps; skip it (and its credits) when Maps already fills every slot.
  const mapsInRadius = filterByRadius(maps.businesses, location, query.radiusKm);
  const needsWeb = deps.contextDev !== null && mapsInRadius.length < maxResults;
  const web = needsWeb
    ? await step("web-search", async () => {
        await deps.onProgress(45, "Searching the web for business sites");
        try {
          const result = await searchBusinessWebsites(deps.contextDev!, query);
          await deps.onCost("web_search", result.credits);
          return { businesses: normalizeSearchResults(result.data), error: null };
        } catch (error) {
          return { businesses: [], error: `Web search: ${describe(error)}` };
        }
      })
    : { businesses: [], error: null };
  if (web.error) warnings.push(web.error);

  const needsOsm = !deps.contextDev || mapsInRadius.length < Math.min(OSM_FALLBACK_THRESHOLD, maxResults);
  const osm = needsOsm
    ? await step("openstreetmap", async () => {
        await deps.onProgress(65, "Checking OpenStreetMap");
        try {
          const data = await deps.overpass(buildOverpassQuery(query.niche, location, query.radiusKm));
          return { businesses: normalizeOverpassElements(data), error: null };
        } catch (error) {
          return { businesses: [], error: `OpenStreetMap: ${describe(error)}` };
        }
      })
    : { businesses: [], error: null };
  if (osm.error) warnings.push(osm.error);

  const attempted = (deps.contextDev ? 1 : 0) + (needsWeb ? 1 : 0) + (needsOsm ? 1 : 0);
  if (warnings.length === attempted) {
    throw new DiscoveryError("Business sources are not responding right now. Please try again in a few minutes.");
  }

  await deps.onProgress(80, "Removing duplicates");
  const inRadius = filterByRadius([...maps.businesses, ...web.businesses, ...osm.businesses], location, query.radiusKm);
  const businesses = dedupeBusinesses(inRadius, location).slice(0, maxResults);

  const sourceCounts: Record<string, number> = {};
  for (const b of businesses) sourceCounts[b.via] = (sourceCounts[b.via] ?? 0) + 1;

  return { location, businesses, sourceCounts, warnings };
}
