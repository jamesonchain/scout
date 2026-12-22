import { z } from "zod";
import { NON_BUSINESS_DOMAINS } from "@/config/directories";
import { normalizeDomain, normalizeWebsite } from "@/lib/domain";
import type { DiscoveredBusiness } from "../types";

const nullableString = z.string().nullish().catch(null);
const nullableNumber = z.number().nullish().catch(null);

/** One place from the Context.dev `google-maps` prebuilt parser. */
export const googlePlaceSchema = z.looseObject({
  place_id: z.string(),
  name: z.string().min(1),
  rating: nullableNumber,
  number_of_reviews: nullableNumber,
  website: nullableString,
  google_category: z.array(z.string()).nullish().catch(null),
  primary_tags: z.array(z.string()).nullish().catch(null),
  google_phone: nullableString,
  latitude: nullableNumber,
  longitude: nullableNumber,
  street_addr: nullableString,
  address: nullableString,
  city: nullableString,
  state: nullableString,
  postal_code: nullableString,
  country: nullableString,
  google_maps_url: nullableString,
});

export const googleMapsResultsSchema = z.object({
  results: z.array(z.unknown()),
});

/** "Acme Plumbing, 1 Main St, Austin, TX" → "1 Main St, Austin, TX". */
function stripNamePrefix(address: string | null | undefined, name: string): string | null {
  if (!address) return null;
  const prefix = `${name}, `;
  return address.startsWith(prefix) ? address.slice(prefix.length) : address;
}

/**
 * Normalizes Google Maps places into businesses. Places without a website,
 * or whose website is a directory or social profile, are dropped: Scout
 * audits websites, so they are not leads.
 */
export function normalizeGooglePlaces(data: unknown): DiscoveredBusiness[] {
  const parsed = googleMapsResultsSchema.safeParse(data);
  if (!parsed.success) return [];

  const businesses: DiscoveredBusiness[] = [];
  for (const item of parsed.data.results) {
    const place = googlePlaceSchema.safeParse(item);
    if (!place.success) continue;
    const p = place.data;

    const website = normalizeWebsite(p.website);
    const domain = normalizeDomain(website);
    if (!website || !domain || NON_BUSINESS_DOMAINS.has(domain)) continue;

    businesses.push({
      name: p.name.trim(),
      domain,
      website,
      phone: p.google_phone ?? null,
      email: null,
      address: stripNamePrefix(p.address, p.name) ?? p.street_addr ?? null,
      city: p.city ?? null,
      region: p.state ?? null,
      postalCode: p.postal_code ?? null,
      country: p.country ?? null,
      latitude: p.latitude ?? null,
      longitude: p.longitude ?? null,
      category: p.google_category?.[0] ?? p.primary_tags?.[0] ?? null,
      rating: p.rating ?? null,
      reviewCount: p.number_of_reviews ?? null,
      source: "context_dev",
      sourceId: p.place_id,
      via: "maps",
      raw: { placeId: p.place_id, mapsUrl: p.google_maps_url ?? null, categories: p.google_category ?? [] },
    });
  }
  return businesses;
}
