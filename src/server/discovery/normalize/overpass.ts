import { z } from "zod";
import { NON_BUSINESS_DOMAINS } from "@/config/directories";
import type { BusinessSocial } from "@/db/schema/businesses";
import { type SocialNetwork, socialFromListing, socialProfile, whatsappNumber } from "@/lib/contacts/socials";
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

/** OSM keys that hold social profiles, as full links or handles. */
const SOCIAL_KEYS: [SocialNetwork, string[]][] = [
  ["facebook", ["contact:facebook", "facebook"]],
  ["instagram", ["contact:instagram", "instagram"]],
  ["x", ["contact:twitter", "contact:x", "twitter"]],
  ["linkedin", ["contact:linkedin", "linkedin"]],
  ["tiktok", ["contact:tiktok", "tiktok"]],
  ["youtube", ["contact:youtube", "youtube"]],
];

function socialsFrom(tags: Record<string, string>, websiteProfile: BusinessSocial | null): BusinessSocial[] {
  const found = new Map<string, BusinessSocial>();
  if (websiteProfile) found.set(websiteProfile.type, websiteProfile);
  for (const [type, keys] of SOCIAL_KEYS) {
    for (const key of keys) {
      const profile = tags[key] ? socialFromListing(type, tags[key]!) : null;
      if (profile && !found.has(type)) found.set(type, profile);
    }
  }
  const whatsapp = tags["contact:whatsapp"] ?? tags.whatsapp;
  const digits = whatsapp ? (whatsappNumber(whatsapp) ?? whatsapp.replace(/\D/g, "")) : "";
  if (digits.length >= 8 && digits.length <= 15) found.set("whatsapp", { type: "whatsapp", url: `https://wa.me/${digits}` });
  return [...found.values()];
}

/**
 * Normalizes Overpass elements into businesses. An element needs a name and
 * a way to reach or find it: its own website, a phone or an address.
 * Businesses without a website are kept, since they need one most. A
 * "website" that is really a social profile is read as that profile.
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
    if (!name) continue;
    const listed = tags.website ?? tags["contact:website"] ?? tags.url ?? null;
    const websiteProfile = listed ? socialProfile(listed) : null;
    let website = websiteProfile ? null : normalizeWebsite(listed);
    let domain = normalizeDomain(website);
    if (!domain || NON_BUSINESS_DOMAINS.has(domain)) {
      website = null;
      domain = null;
    }
    const phone = tags.phone ?? tags["contact:phone"] ?? tags["contact:mobile"] ?? null;
    const address = streetAddress(tags);
    if (!website && !phone && !address) continue;

    const point = element.data.center ?? element.data;
    const categoryKey = CATEGORY_KEYS.find((key) => tags[key]);

    businesses.push({
      name,
      domain,
      website,
      phone,
      email: tags.email ?? tags["contact:email"] ?? null,
      address,
      city: tags["addr:city"] ?? null,
      region: tags["addr:state"] ?? tags["addr:province"] ?? null,
      postalCode: tags["addr:postcode"] ?? null,
      country: tags["addr:country"] ?? null,
      countryCode: /^[A-Za-z]{2}$/.test(tags["addr:country"] ?? "") ? tags["addr:country"]!.toUpperCase() : null,
      latitude: point.lat ?? null,
      longitude: point.lon ?? null,
      category: categoryKey ? humanize(tags[categoryKey]!) : null,
      rating: null,
      reviewCount: null,
      socials: socialsFrom(tags, websiteProfile),
      source: "osm",
      sourceId: `${type}/${id}`,
      via: "osm",
      // A brand tag with its own Wikidata entry marks a chain branch (see chainBrand).
      raw: {
        osmType: type,
        osmId: id,
        ...(tags.brand && tags["brand:wikidata"] ? { brand: tags.brand } : {}),
        // For a mockup homepage: OpenStreetMap's opening hours, one rule a line.
        ...(tags.opening_hours ? { hours: tags.opening_hours.split(";").map((rule) => rule.trim()).filter(Boolean) } : {}),
      },
    });
  }
  return businesses;
}
