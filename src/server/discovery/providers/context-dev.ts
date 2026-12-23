import { PROVIDER_TIME_LIMIT_MS } from "@/config/runtime";
import type { ContextDevClient } from "@/server/providers/context-dev";
import { creditsUsed } from "@/server/providers/credits";
import { type LatLng, zoomForRadiusKm } from "@/lib/geo";
import { ProviderError } from "./http";

/** A provider payload plus the Context.dev credits it cost. */
export type PaidResult = { data: unknown; credits: number };

/** How many web results to request: 2 credits per search. */
export const WEB_SEARCH_LIMIT = 20;

/**
 * Google Maps search URL centered on the location at a zoom that covers the
 * radius, e.g. https://www.google.com/maps/search/plumbers%20in%20Austin/@30.27,-97.74,12z
 */
export function googleMapsSearchUrl(niche: string, location: string, center: LatLng, radiusKm: number): string {
  const query = encodeURIComponent(`${niche.trim()} in ${location.trim()}`);
  return `https://www.google.com/maps/search/${query}/@${center.lat.toFixed(6)},${center.lng.toFixed(6)},${zoomForRadiusKm(radiusKm)}z`;
}

/**
 * Lists businesses from Google Maps with the Context.dev `google-maps`
 * prebuilt parser. Returns `parsed.data` ({ results: [...] }).
 */
export async function fetchMapsListings(
  client: ContextDevClient,
  input: { niche: string; location: string; center: LatLng; radiusKm: number },
): Promise<PaidResult> {
  const response = await client.web.scrape({
    url: googleMapsSearchUrl(input.niche, input.location, input.center, input.radiusKm),
    formats: { parse: true },
    parseParams: { type: "prebuilt", parser: "google-maps" },
    timeoutOpts: { milliseconds: PROVIDER_TIME_LIMIT_MS },
  });
  const credits = creditsUsed(response, 1);
  if (!response.parsed?.success) {
    throw new ProviderError("context_dev", response.parsed?.message ?? "Google Maps listing failed");
  }
  return { data: response.parsed.data, credits };
}

/** Searches the web for business sites in the niche and location. */
export async function searchBusinessWebsites(
  client: ContextDevClient,
  input: { niche: string; location: string },
): Promise<PaidResult> {
  const response = await client.search({
    query: `${input.niche.trim()} in ${input.location.trim()}`,
    limit: WEB_SEARCH_LIMIT,
  });
  return { data: response, credits: creditsUsed(response, Math.ceil(WEB_SEARCH_LIMIT / 10)) };
}
