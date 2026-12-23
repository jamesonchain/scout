import { z } from "zod";
import { NON_BUSINESS_DOMAINS } from "@/config/directories";
import { socialProfile } from "@/lib/contacts/socials";
import { normalizeDomain, normalizeWebsite } from "@/lib/domain";
import type { BBox } from "@/lib/geo";
import type { DiscoveredBusiness } from "../types";
import { type FetchLike, ProviderError } from "./http";

export const PLACES_TEXT_SEARCH_URL = "https://places.googleapis.com/v1/places:searchText";

/**
 * Only the fields Scout uses. Phone, website and rating fields put each
 * request in the "Text Search Enterprise" price tier; see config/costs.
 */
export const PLACES_FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.websiteUri",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.rating",
  "places.userRatingCount",
  "places.types",
  "places.primaryTypeDisplayName",
  "places.addressComponents",
  "nextPageToken",
].join(",");

/** Google returns at most 20 places a page and 60 across pages. */
export const PLACES_PAGE_SIZE = 20;

const text = z.object({ text: z.string() }).nullish().catch(null);

const placeSchema = z.looseObject({
  id: z.string(),
  displayName: text,
  formattedAddress: z.string().nullish().catch(null),
  location: z.object({ latitude: z.number(), longitude: z.number() }).nullish().catch(null),
  websiteUri: z.string().nullish().catch(null),
  nationalPhoneNumber: z.string().nullish().catch(null),
  internationalPhoneNumber: z.string().nullish().catch(null),
  rating: z.number().nullish().catch(null),
  userRatingCount: z.number().nullish().catch(null),
  types: z.array(z.string()).nullish().catch(null),
  primaryTypeDisplayName: text,
  addressComponents: z
    .array(z.object({ longText: z.string().optional(), shortText: z.string().optional(), types: z.array(z.string()) }))
    .nullish()
    .catch(null),
});

const responseSchema = z.object({ places: z.array(z.unknown()).default([]), nextPageToken: z.string().optional() });

/**
 * Searches Google Places for businesses matching `query` inside a tile.
 * One call, one page of up to 20 places. Throws a ProviderError on failure.
 */
export async function searchPlacesText(
  input: { query: string; tile: BBox; apiKey: string; pageToken?: string },
  fetchImpl: FetchLike = fetch,
): Promise<unknown> {
  const response = await fetchImpl(PLACES_TEXT_SEARCH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": input.apiKey,
      "X-Goog-FieldMask": PLACES_FIELD_MASK,
    },
    body: JSON.stringify({
      textQuery: input.query,
      pageSize: PLACES_PAGE_SIZE,
      locationRestriction: {
        rectangle: {
          low: { latitude: input.tile.south, longitude: input.tile.west },
          high: { latitude: input.tile.north, longitude: input.tile.east },
        },
      },
      ...(input.pageToken ? { pageToken: input.pageToken } : {}),
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new ProviderError("google_places", `HTTP ${response.status}`, response.status);
  return response.json();
}

/** "plumber" → "Plumber", "car_repair" → "Car repair". */
const humanize = (value: string) => {
  const words = value.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/**
 * Normalizes a Text Search response. Places without a website are kept when
 * they give a phone or address; a website that is a social profile becomes
 * that profile.
 */
export function normalizePlacesText(data: unknown): { businesses: DiscoveredBusiness[]; nextPageToken: string | null } {
  const parsed = responseSchema.safeParse(data);
  if (!parsed.success) return { businesses: [], nextPageToken: null };

  const businesses: DiscoveredBusiness[] = [];
  for (const item of parsed.data.places) {
    const place = placeSchema.safeParse(item);
    if (!place.success) continue;
    const p = place.data;
    const name = p.displayName?.text.trim();
    if (!name) continue;

    const profile = p.websiteUri ? socialProfile(p.websiteUri) : null;
    let website = profile ? null : normalizeWebsite(p.websiteUri);
    let domain = normalizeDomain(website);
    if (!domain || NON_BUSINESS_DOMAINS.has(domain)) {
      website = null;
      domain = null;
    }
    const phone = p.internationalPhoneNumber ?? p.nationalPhoneNumber ?? null;
    const address = p.formattedAddress ?? null;
    if (!website && !phone && !address) continue;

    const part = (type: string) => p.addressComponents?.find((c) => c.types.includes(type));
    const types = (p.types ?? []).filter((t) => t !== "point_of_interest" && t !== "establishment");
    businesses.push({
      name,
      domain,
      website,
      phone,
      email: null,
      address,
      city: part("locality")?.longText ?? part("postal_town")?.longText ?? null,
      region: part("administrative_area_level_1")?.longText ?? null,
      postalCode: part("postal_code")?.longText ?? null,
      country: part("country")?.longText ?? null,
      countryCode: part("country")?.shortText?.toUpperCase() ?? null,
      latitude: p.location?.latitude ?? null,
      longitude: p.location?.longitude ?? null,
      category: p.primaryTypeDisplayName?.text ?? (types[0] ? humanize(types[0]) : null),
      rating: p.rating ?? null,
      reviewCount: p.userRatingCount ?? null,
      socials: profile ? [profile] : [],
      source: "google_places",
      sourceId: p.id,
      via: "places",
      raw: { placesId: p.id, categories: [p.primaryTypeDisplayName?.text, ...types.map(humanize)].filter(Boolean) },
    });
  }
  return { businesses, nextPageToken: parsed.data.nextPageToken || null };
}
