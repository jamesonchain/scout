import { z } from "zod";
import { NON_BUSINESS_DOMAINS } from "@/config/directories";
import { normalizeDomain, normalizeWebsite } from "@/lib/domain";
import type { DiscoveredBusiness } from "../types";

const searchResultSchema = z.object({
  url: z.string(),
  title: z.string().default(""),
  description: z.string().nullish(),
});

export const searchResponseSchema = z.object({
  results: z.array(z.unknown()),
});

/** Titles of roundups and guides rather than a single business's site. */
const LISTICLE_TITLE =
  /\b(top|best)\s+\d+\b|\b\d+\s+(best|top|trusted|great|local|recommended)\b|\bthe best\b|\b(guide|reviews?|near me|directory|list of)\b/i;

/** Segments that read as a tagline or offer, not a business name. */
const TAGLINE = /\d|\b(free|estimates?|call|today|same[- ]day|licensed|insured|affordable|emergency|official site|home ?page)\b/i;

const compact = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Picks the business name from a page title such as
 * "Plumber in Austin, TX | Master Plumbers | Plumb & Order". Prefers the
 * segment that matches the domain ("plumbandorder.com" → "Plumb & Order"),
 * then the last segment that is not a tagline, which is where most sites put
 * their brand, and finally the domain itself.
 */
export function nameFromTitle(title: string, domain: string): string | null {
  const segments = title
    .split(/\s+[|–—·•:]\s+|\s+-\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2 && s.length <= 80);
  if (segments.length === 0) return null;

  const label = compact(domain.split(".")[0] ?? "");
  const matching = segments.find((segment) => {
    const c = compact(segment);
    return c.length >= 4 && (label.includes(c) || c.includes(label));
  });
  if (matching) return matching;
  if (segments.length === 1) return segments[0]!;
  return segments.findLast((segment) => !TAGLINE.test(segment)) ?? domain;
}

/**
 * Normalizes web search results into businesses: drops directories, social
 * profiles and "10 best" roundups, and keeps one result per domain.
 * Search results carry no address or coordinates.
 */
export function normalizeSearchResults(data: unknown): DiscoveredBusiness[] {
  const parsed = searchResponseSchema.safeParse(data);
  if (!parsed.success) return [];

  const businesses: DiscoveredBusiness[] = [];
  const seen = new Set<string>();
  for (const item of parsed.data.results) {
    const result = searchResultSchema.safeParse(item);
    if (!result.success) continue;
    const { url, title } = result.data;

    const website = normalizeWebsite(url);
    const domain = normalizeDomain(website);
    if (!website || !domain || seen.has(domain) || NON_BUSINESS_DOMAINS.has(domain)) continue;
    if (LISTICLE_TITLE.test(title)) continue;

    const name = nameFromTitle(title, domain);
    if (!name) continue;
    seen.add(domain);

    businesses.push({
      name,
      domain,
      website,
      phone: null,
      email: null,
      address: null,
      city: null,
      region: null,
      postalCode: null,
      country: null,
      latitude: null,
      longitude: null,
      category: null,
      rating: null,
      reviewCount: null,
      source: "context_dev",
      sourceId: `search:${domain}`,
      via: "search",
      raw: { title, description: result.data.description ?? null },
    });
  }
  return businesses;
}
