import { matchNiche } from "@/config/niches";
import type { DiscoveredBusiness } from "./types";

/** Words too common to say anything about a niche. */
const STOP_WORDS = new Set(["and", "the", "for", "near", "services", "service", "shop", "shops", "store", "stores", "company", "local"]);

/**
 * Words that mark a business as part of the niche: the catalog's keywords
 * when the niche is known, otherwise the stems of the words typed
 * ("escape rooms" → "escape", "room").
 */
export function nicheWords(niche: string): string[] {
  const known = matchNiche(niche);
  if (known) return [...known.keywords];
  return niche
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word))
    .map((word) => word.replace(/(ies)$/, "y").replace(/s$/, ""));
}

const textMatches = (text: string, word: string) =>
  word.length <= 3 ? new RegExp(`\\b${word}s?\\b`).test(text) : text.includes(word);

/**
 * Categories that say nothing about the trade, where the name has to decide:
 * a "Contractor" called "JDS Electrical & Plumbing" is a plumber.
 */
const GENERIC_CATEGORIES = new Set([
  "contractor",
  "general contractor",
  "establishment",
  "point of interest",
  "service",
  "business",
  "local business",
  "corporate office",
  "home services",
]);

const asText = (values: unknown[]) =>
  values
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .map((value) => value.trim().toLowerCase());

/**
 * True when a map or web listing belongs to the niche. Its category decides:
 * a listing whose categories name another trade is dropped even if its name
 * matches (a "Hardware store" called "Plumbing Supplies" is not a plumber).
 * The name decides only when the categories are missing or generic. Map
 * searches drift to whatever is nearby, so these are checked. OpenStreetMap
 * results are found by the niche's own tags and always belong.
 */
export function isRelevantToNiche(business: DiscoveredBusiness, niche: string): boolean {
  if (business.via === "osm") return true;
  const words = nicheWords(niche);
  if (words.length === 0) return true;
  const fits = (text: string) => words.some((word) => textMatches(text, word));
  const categories = asText([business.category, ...(Array.isArray(business.raw.categories) ? business.raw.categories : [])]);
  if (categories.some(fits)) return true;
  const specific = categories.filter((c) => !GENERIC_CATEGORIES.has(c));
  if (specific.length > 0) return false;
  return fits(business.name.toLowerCase());
}
