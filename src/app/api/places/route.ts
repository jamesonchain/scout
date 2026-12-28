import { MIN_QUERY_LENGTH } from "@/lib/places/normalize";
import { clientIp } from "@/lib/rate-limit";
import { cachedSearchPlaces } from "@/server/places/search";
import { consumeRateLimit } from "@/server/rate-limit";

/** Longest text read; no city name with its region and country is longer. */
const MAX_QUERY = 100;

/**
 * City suggestions for the location field: GET /api/places?q=man answers up
 * to 8 cities from Scout's own GeoNames table (never a third party geocoder).
 * Answers are cached by their normalized text on the server for a day and
 * by browsers and the CDN for an hour, so common prefixes cost no query.
 */
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("q") ?? "";
  const q = raw.trim().toLowerCase().replace(/\s+/g, " ").slice(0, MAX_QUERY);
  if (q.length < MIN_QUERY_LENGTH) return Response.json({ places: [] });

  const limit = await consumeRateLimit("placeSearch", clientIp(request.headers));
  if (!limit.allowed) {
    return Response.json(
      { places: [], error: "Too many lookups. Wait a moment and try again." },
      { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } },
    );
  }

  const places = await cachedSearchPlaces(q);
  return Response.json(
    { places },
    { headers: { "cache-control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400" } },
  );
}
