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
 * True when a map or web listing belongs to the niche: its categories or
 * its name use one of the niche's words. Map searches drift to whatever is
 * nearby (a search for plumbers can return a bank), so these are checked.
 * OpenStreetMap results are found by their tags and always belong.
 */
export function isRelevantToNiche(business: DiscoveredBusiness, niche: string): boolean {
  if (business.via === "osm") return true;
  const words = nicheWords(niche);
  if (words.length === 0) return true;
  const categories = Array.isArray(business.raw.categories) ? (business.raw.categories as unknown[]) : [];
  const text = [business.name, business.category, ...categories]
    .filter((value): value is string => typeof value === "string")
    .join(" | ")
    .toLowerCase();
  return words.some((word) => textMatches(text, word));
}
