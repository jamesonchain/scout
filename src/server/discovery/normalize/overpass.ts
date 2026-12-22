import { z } from "zod";
import { NON_BUSINESS_DOMAINS } from "@/config/directories";
import { normalizeDomain, normalizeWebsite } from "@/lib/domain";
import type { DiscoveredBusiness } from "../types";

const overpassElementSchema = z.object({
  type: z.enum(["node", "way", "relation"]),
  id: z.number(),
  lat: z.number().optional(),
  lon: z.number().optional(),
  center: z.object({ lat: z.number(), lon: z.number() }).optional(),
  tags: z.record(z.string(), z.string()).default({}),
});

export const overpassResponseSchema = z.object({
  elements: z.array(z.unknown()),
});

const CATEGORY_KEYS = ["craft", "shop", "amenity", "office", "healthcare", "leisure", "tourism"] as const;

/** "car_repair" → "Car repair". */
function humanize(value: string): string {
  const text = value.replace(/_/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Joins "701 Tillery Street, Unit 12". */
function streetAddress(tags: Record<string, string>): string | null {
  const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
  if (!street) return tags["addr:full"] ?? null;
  return tags["addr:unit"] ? `${street}, Unit ${tags["addr:unit"]}` : street;
}

/**
 * Normalizes Overpass elements into businesses. Only elements with a name and
 * an own website are kept.
 */
export function normalizeOverpassElements(data: unknown): DiscoveredBusiness[] {
  const parsed = overpassResponseSchema.safeParse(data);
  if (!parsed.success) return [];

  const businesses: DiscoveredBusiness[] = [];
  for (const item of parsed.data.elements) {
    const element = overpassElementSchema.safeParse(item);
    if (!element.success) continue;
    const { tags, type, id } = element.data;

    const name = tags.name?.trim();
    const website = normalizeWebsite(tags.website ?? tags["contact:website"] ?? tags.url);
    const domain = normalizeDomain(website);
    if (!name || !website || !domain || NON_BUSINESS_DOMAINS.has(domain)) continue;

    const point = element.data.center ?? element.data;
    const categoryKey = CATEGORY_KEYS.find((key) => tags[key]);

    businesses.push({
      name,
      domain,
      website,
      phone: tags.phone ?? tags["contact:phone"] ?? null,
      email: tags.email ?? tags["contact:email"] ?? null,
      address: streetAddress(tags),
      city: tags["addr:city"] ?? null,
      region: tags["addr:state"] ?? tags["addr:province"] ?? null,
      postalCode: tags["addr:postcode"] ?? null,
      country: tags["addr:country"] ?? null,
      latitude: point.lat ?? null,
      longitude: point.lon ?? null,
      category: categoryKey ? humanize(tags[categoryKey]!) : null,
      rating: null,
      reviewCount: null,
      source: "osm",
      sourceId: `${type}/${id}`,
      via: "osm",
      raw: { osmType: type, osmId: id },
    });
  }
  return businesses;
}
