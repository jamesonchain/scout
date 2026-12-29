import { type BBox, bboxContains } from "@/lib/geo";
import { withFoundCount } from "@/lib/search-progress";
import { dedupeBusinesses, filterByRadius } from "./dedupe";
import { normalizeGooglePlaces } from "./normalize/google-maps";
import { normalizeOverpassElements } from "./normalize/overpass";
import { normalizeSearchResults } from "./normalize/search";
import { normalizePlacesText } from "./providers/google-places";
import { buildTileQuery } from "./providers/overpass";
import { isRelevantToNiche } from "./relevance";
import { type Tile, chooseTileKm, planTiles, searchArea } from "./tiles";
import type { DiscoveredBusiness, DiscoveryQuery, GeocodedLocation } from "./types";

/** Most businesses one page of a search keeps, nearest first. "Load more" fetches the next page. */
export const MAX_RESULTS = 100;

/** A page stops once it has this many businesses, so the first results come back quickly. */
export const PAGE_TARGET = 60;

/** Most listings outside the niche kept per page, after the ones in it, for "show anyway". */
export const OFF_NICHE_LIMIT = 20;

/** Tiles searched together in one OpenStreetMap query (and one job step). */
export const TILES_PER_BATCH = 4;

/** Most batches in one page, so a sparse country does not run for ever. */
export const MAX_BATCHES_PER_PAGE = 3;

/** Fewer OpenStreetMap businesses than this in a tile means OSM is thin there: map listings fill in. */
export const SPARSE_PER_TILE = 6;

/** Below this many businesses after the first batches, a web search looks for more websites. */
export const WEB_SEARCH_BELOW = 10;

/**
 * Runs a named unit of work. Inside Inngest this is `step.run`, which
 * memoizes results across retries; inline it simply calls `fn`.
 */
export type StepRunner = <T>(id: string, fn: () => Promise<T>) => Promise<T>;

/** A paid call to record in usage costs. */
export type SourceCost = { provider: "context_dev" | "google_places"; operation: string; units: number };

/** A paid answer plus what it cost: Context.dev credits, or Google requests. Zero when it came from the cache. */
export type Paid = { data: unknown; units: number };

export type DiscoveryDeps = {
  step: StepRunner;
  geocode: (location: string) => Promise<GeocodedLocation | null>;
  overpass: (query: string) => Promise<unknown>;
  /** Google Maps listings around one tile through Context.dev; null when Context.dev is not configured. */
  mapsListing: ((input: { niche: string; location: string; tile: Tile }) => Promise<Paid>) | null;
  /** Context.dev web search; null when Context.dev is not configured. */
  webSearch: ((input: { niche: string; location: string }) => Promise<Paid>) | null;
  /** Google Places text search in one tile; null unless the feature flag and key are set. */
  places: ((input: { niche: string; tile: Tile }) => Promise<Paid>) | null;
  onProgress: (progress: number, message: string) => Promise<void>;
  onCost: (cost: SourceCost) => Promise<void>;
  /** Most businesses to keep; defaults to MAX_RESULTS. Lower in development to save credits. */
  maxResults?: number;
};

/** Where the previous page stopped. A new search starts at zero tiles with no grid yet. */
export type DiscoveryCursor = { tilesDone: number; tileKm: number | null };

export type DiscoveryResult = {
  location: GeocodedLocation;
  area: BBox;
  tileKm: number;
  tilesTotal: number;
  /** Tiles searched after this page, the next page's starting point. */
  tilesDone: number;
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

/** Keeps businesses inside the search: the circle for a radius search, the place's box otherwise. */
function insideSearch(list: DiscoveredBusiness[], location: GeocodedLocation, area: BBox, radiusKm: number) {
  if (radiusKm > 0) return filterByRadius(list, location, radiusKm);
  return list.filter(
    (b) => b.latitude === null || b.longitude === null || bboxContains(area, { lat: b.latitude, lng: b.longitude }),
  );
}

const inTile = (tile: Tile) => (b: DiscoveredBusiness) =>
  b.latitude === null || b.longitude === null || bboxContains(tile, { lat: b.latitude, lng: b.longitude });

type BatchResult = { businesses: DiscoveredBusiness[]; warnings: string[]; attempted: number; failed: number };

/**
 * Finds businesses for a niche in a place, a page at a time. The area (the
 * circle, or the whole place for radius 0) is split into tiles, nearest
 * first. Each batch of tiles asks OpenStreetMap, which is free; where OSM
 * is thin, Google Maps listings through Context.dev fill in, and Google
 * Places when it is turned on. Businesses with and without websites are
 * kept, filtered to the area and deduplicated. Listings outside the niche
 * are kept too, after the ones in it and capped, so the leads table can
 * hide them and still show them on request; only businesses in the niche
 * count toward a page and the result cap.
 */
export async function discoverBusinesses(
  query: DiscoveryQuery,
  deps: DiscoveryDeps,
  cursor: DiscoveryCursor = { tilesDone: 0, tileKm: null },
): Promise<DiscoveryResult> {
  const { step } = deps;
  const maxResults = Math.min(deps.maxResults ?? MAX_RESULTS, MAX_RESULTS);
  const pageTarget = Math.min(PAGE_TARGET, maxResults);

  const location =
    query.place ??
    (await step("geocode", async () => {
      await deps.onProgress(5, `Finding ${query.location}`);
      return deps.geocode(query.location);
    }));
  if (!location) {
    throw new DiscoveryError(`We couldn't find "${query.location}". Try a city, region or country, like "Manchester, UK".`);
  }

  const area = searchArea(location, query.radiusKm);
  const tileKm = cursor.tileKm ?? chooseTileKm(area);
  const tiles = planTiles(area, location, tileKm);
  const firstPage = cursor.tilesDone === 0;
  const inNiche = (businesses: DiscoveredBusiness[]) => businesses.filter((b) => isRelevantToNiche(b, query.niche));

  const found: DiscoveredBusiness[] = [];
  const warnings: string[] = [];
  let attempted = 0;
  let failed = 0;
  let next = Math.min(cursor.tilesDone, tiles.length);
  let foundSoFar = 0;

  for (let batch = 0; batch < MAX_BATCHES_PER_PAGE && next < tiles.length; batch++) {
    const group = tiles.slice(next, next + TILES_PER_BATCH);
    const label = tiles.length > 1 ? ` (area ${group[0]!.index + 1}–${group.at(-1)!.index + 1} of ${tiles.length})` : "";
    const progress = Math.min(85, 15 + Math.round((70 * (batch + 1)) / MAX_BATCHES_PER_PAGE));
    const result = await step(`tiles-${group[0]!.index}`, async (): Promise<BatchResult> => {
      await deps.onProgress(progress, withFoundCount(`Searching for ${query.niche.toLowerCase()}${label}`, foundSoFar));
      return searchBatch(query, location, group, deps);
    });
    found.push(...insideSearch(result.businesses, location, area, query.radiusKm));
    warnings.push(...result.warnings);
    attempted += result.attempted;
    failed += result.failed;
    next += group.length;
    foundSoFar = inNiche(dedupeBusinesses(found, location)).length;
    if (foundSoFar >= pageTarget) break;
  }

  if (firstPage && deps.webSearch && inNiche(dedupeBusinesses(found, location)).length < WEB_SEARCH_BELOW) {
    const web = await step("web-search", async () => {
      await deps.onProgress(88, withFoundCount("Searching the web for business sites", foundSoFar));
      try {
        const paid = await deps.webSearch!({ niche: query.niche, location: query.location });
        if (paid.units > 0) await deps.onCost({ provider: "context_dev", operation: "web_search", units: paid.units });
        return { businesses: normalizeSearchResults(paid.data), error: null };
      } catch (error) {
        return { businesses: [], error: `Web search: ${describe(error)}` };
      }
    });
    attempted += 1;
    if (web.error) {
      warnings.push(web.error);
      failed += 1;
    }
    found.push(...web.businesses);
  }

  if (attempted > 0 && failed === attempted) {
    throw new DiscoveryError("Business sources are not responding right now. Please try again in a few minutes.");
  }

  const unique = dedupeBusinesses(found, location);
  const onNiche = inNiche(unique);
  await deps.onProgress(90, withFoundCount("Removing duplicates", onNiche.length));
  const offNiche = unique.filter((b) => !onNiche.includes(b));
  const businesses = [...onNiche.slice(0, maxResults), ...offNiche.slice(0, Math.min(OFF_NICHE_LIMIT, maxResults))];
  const sourceCounts: Record<string, number> = {};
  for (const b of businesses) sourceCounts[b.via] = (sourceCounts[b.via] ?? 0) + 1;

  return { location, area, tileKm, tilesTotal: tiles.length, tilesDone: next, businesses, sourceCounts, warnings };
}

/** One batch of tiles: OpenStreetMap, then map listings and Places where OSM is thin. */
async function searchBatch(
  query: DiscoveryQuery,
  location: GeocodedLocation,
  tiles: Tile[],
  deps: DiscoveryDeps,
): Promise<BatchResult> {
  const out: BatchResult = { businesses: [], warnings: [], attempted: 1, failed: 0 };
  try {
    out.businesses.push(...normalizeOverpassElements(await deps.overpass(buildTileQuery(query.niche, tiles))));
  } catch (error) {
    out.warnings.push(`OpenStreetMap: ${describe(error)}`);
    out.failed += 1;
  }

  const sparse = (tile: Tile) =>
    out.businesses.filter((b) => inTile(tile)(b) && isRelevantToNiche(b, query.niche)).length < SPARSE_PER_TILE;

  if (deps.mapsListing) {
    for (const tile of tiles.filter(sparse)) {
      out.attempted += 1;
      try {
        const paid = await deps.mapsListing({ niche: query.niche, location: location.label, tile });
        if (paid.units > 0) {
          await deps.onCost({ provider: "context_dev", operation: "google_maps_listing", units: paid.units });
        }
        out.businesses.push(
          ...normalizeGooglePlaces(paid.data).filter(inTile(tile)),
        );
      } catch (error) {
        out.warnings.push(`Google Maps: ${describe(error)}`);
        out.failed += 1;
      }
    }
  }

  if (deps.places) {
    for (const tile of tiles.filter(sparse)) {
      out.attempted += 1;
      try {
        const paid = await deps.places({ niche: query.niche, tile });
        if (paid.units > 0) await deps.onCost({ provider: "google_places", operation: "text_search", units: paid.units });
        out.businesses.push(...normalizePlacesText(paid.data).businesses);
      } catch (error) {
        out.warnings.push(`Google Places: ${describe(error)}`);
        out.failed += 1;
      }
    }
  }
  return out;
}
