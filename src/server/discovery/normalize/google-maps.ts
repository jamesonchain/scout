import { z } from "zod";
import { NON_BUSINESS_DOMAINS } from "@/config/directories";
import { socialProfile } from "@/lib/contacts/socials";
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
  google_hours: z
    .array(z.object({ day: z.string(), times: z.array(z.string()) }))
    .nullish()
    .catch(null),
  google_image: nullableString,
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
 * Normalizes Google Maps places into businesses. Places without a website
 * are kept when they list a phone or address, since they need a website
 * most. A website that is really a social profile is kept as that profile;
 * one on a directory is ignored.
 */
export function normalizeGooglePlaces(data: unknown): DiscoveredBusiness[] {
  const parsed = googleMapsResultsSchema.safeParse(data);
  if (!parsed.success) return [];

  const businesses: DiscoveredBusiness[] = [];
  for (const item of parsed.data.results) {
    const place = googlePlaceSchema.safeParse(item);
    if (!place.success) continue;
    const p = place.data;

    const profile = p.website ? socialProfile(p.website) : null;
    let website = profile ? null : normalizeWebsite(p.website);
    let domain = normalizeDomain(website);
    if (!domain || NON_BUSINESS_DOMAINS.has(domain)) {
      website = null;
      domain = null;
    }
    const address = stripNamePrefix(p.address, p.name) ?? p.street_addr ?? null;
    if (!website && !p.google_phone && !address) continue;

    businesses.push({
      name: p.name.trim(),
      domain,
      website,
      phone: p.google_phone ?? null,
      email: null,
      address,
      city: p.city ?? null,
      region: p.state ?? null,
      postalCode: p.postal_code ?? null,
      country: p.country ?? null,
      latitude: p.latitude ?? null,
      longitude: p.longitude ?? null,
      category: p.google_category?.[0] ?? p.primary_tags?.[0] ?? null,
      rating: p.rating ?? null,
      reviewCount: p.number_of_reviews ?? null,
      socials: profile ? [profile] : [],
      source: "context_dev",
      sourceId: p.place_id,
      via: "maps",
      raw: {
        placeId: p.place_id,
        mapsUrl: p.google_maps_url ?? null,
        categories: p.google_category ?? [],
        // For a mockup homepage: the listing's own opening hours and photo.
        ...(p.google_hours?.length ? { hours: p.google_hours.map((d) => `${d.day}: ${d.times.join(", ")}`) } : {}),
        ...(p.google_image && /^https:\/\//.test(p.google_image) ? { photo: p.google_image } : {}),
      },
    });
  }
  return businesses;
}
