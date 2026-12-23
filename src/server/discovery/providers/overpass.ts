import { osmTagsForNiche } from "@/config/niches";
import type { BBox, LatLng } from "@/lib/geo";
import { DISCOVERY_USER_AGENT, type FetchLike, ProviderError } from "./http";

/**
 * Public Overpass instances, tried in order. They are best effort: the main
 * instance is often at capacity, so each request falls through to the next.
 */
export const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
] as const;

const MAX_ELEMENTS = 200;

/** Escapes a value for use inside an Overpass QL double quoted string. */
const quote = (value: string) => value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');

/** Escapes regex metacharacters so user text is matched literally. */
const literal = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** "Escape rooms" → "escape room": a loose name match for unmapped niches. */
function nameStem(niche: string): string {
  return niche.trim().toLowerCase().replace(/(ies)$/, "y").replace(/s$/, "");
}

/**
 * Builds an Overpass QL query for businesses in a niche within a radius that
 * list a website. Mapped niches use OSM tags; others match on name.
 */
export function buildOverpassQuery(niche: string, center: LatLng, radiusKm: number): string {
  const around = `(around:${Math.round(radiusKm * 1000)},${center.lat.toFixed(6)},${center.lng.toFixed(6)})`;
  const tags = osmTagsForNiche(niche);
  const filters = tags.length
    ? tags.map(([key, value]) => `["${quote(key)}"="${quote(value)}"]`)
    : [`["name"~"${quote(literal(nameStem(niche)))}",i]`];

  const lines = filters.flatMap((filter) =>
    ["website", "contact:website"].map((site) => `  nwr${filter}["${site}"]${around};`),
  );
  return `[out:json][timeout:25];\n(\n${lines.join("\n")}\n);\nout center tags ${MAX_ELEMENTS};`;
}

/** Most elements one tile query returns; a full answer means the tile is dense. */
export const MAX_TILE_ELEMENTS = 500;

const box = (b: BBox) => `(${[b.south, b.west, b.north, b.east].map((n) => n.toFixed(6)).join(",")})`;

/**
 * Builds an Overpass QL query for named businesses in a niche inside a batch
 * of tiles, with or without a website: businesses without one are leads too.
 * Mapped niches use OSM tags; others match on name.
 */
export function buildTileQuery(niche: string, tiles: BBox[], limit = MAX_TILE_ELEMENTS): string {
  const tags = osmTagsForNiche(niche);
  const filters = tags.length
    ? tags.map(([key, value]) => `["${quote(key)}"="${quote(value)}"]["name"]`)
    : [`["name"~"${quote(literal(nameStem(niche)))}",i]`];
  const lines = tiles.flatMap((tile) => filters.map((filter) => `  nwr${filter}${box(tile)};`));
  return `[out:json][timeout:40];\n(\n${lines.join("\n")}\n);\nout center tags ${limit};`;
}

/**
 * Runs a query against the Overpass endpoints until one returns JSON.
 * Throws a ProviderError when every endpoint fails.
 */
export async function queryOverpass(query: string, fetchImpl: FetchLike = fetch): Promise<unknown> {
  const failures: string[] = [];
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetchImpl(endpoint, {
        method: "POST",
        headers: {
          "User-Agent": DISCOVERY_USER_AGENT,
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: new URLSearchParams({ data: query }).toString(),
        signal: AbortSignal.timeout(30_000),
      });
      const type = response.headers.get("content-type") ?? "";
      if (!response.ok || !type.includes("json")) {
        failures.push(`${new URL(endpoint).host} ${response.status}`);
        continue;
      }
      return await response.json();
    } catch (error) {
      failures.push(`${new URL(endpoint).host} ${error instanceof Error ? error.name : "error"}`);
    }
  }
  throw new ProviderError("overpass", `all endpoints failed (${failures.join(", ")})`);
}
