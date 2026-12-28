import { COUNTRY_ALIASES, type PlaceQuery, REGION_CODES } from "./normalize";

/** A city as the autocomplete shows it and a search uses it. */
export type Place = {
  /** GeoNames id. */
  id: number;
  name: string;
  region: string | null;
  country: string;
  /** ISO 3166-1 alpha-2, upper case. */
  countryCode: string;
  latitude: number;
  longitude: number;
  population: number;
};

/** A city found by a prefix search, with the keys that matched. */
export type PlaceCandidate = Place & {
  /** Keys of its own name and its ASCII name. */
  nameKeys: string[];
  /** Every key of the city that starts with the query, own and alternate names. */
  matchedKeys: string[];
  /** Keys of its region and country, for hints like "England" or "UK". */
  regionKey: string | null;
  countryKey: string;
};

/** Most suggestions shown at once. */
export const MAX_SUGGESTIONS = 8;

/** "Manchester, England, United Kingdom". */
export function placeLabel(place: Pick<Place, "name" | "region" | "country">): string {
  return [place.name, place.region && place.region !== place.name ? place.region : null, place.country].filter(Boolean).join(", ");
}

/** The country's flag as an emoji, from its two letter code. */
export function countryFlag(countryCode: string): string {
  if (!/^[A-Za-z]{2}$/.test(countryCode)) return "";
  return String.fromCodePoint(...[...countryCode.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/**
 * An alternate name counts as an exact match from this many letters, so
 * "bombay" finds Mumbai first but "man" or "lon" don't put a village whose
 * other name happens to be "Man" above Manchester.
 */
export const EXACT_ALTERNATE_MIN = 4;

/** 0: a name is exactly what was typed. 1: its own name starts with it. 2: only an alternate name does. */
export function matchTier(candidate: PlaceCandidate, name: string): 0 | 1 | 2 {
  if (candidate.nameKeys.includes(name)) return 0;
  if (name.length >= EXACT_ALTERNATE_MIN && candidate.matchedKeys.includes(name)) return 0;
  if (candidate.nameKeys.some((key) => key.startsWith(name))) return 1;
  return 2;
}

/** True when a hint after the comma fits the city: its region, its country, or the country's code or common name. */
function fitsHint(candidate: PlaceCandidate, hint: string): boolean {
  const code = candidate.countryCode.toLowerCase();
  if (hint === code || COUNTRY_ALIASES[hint] === candidate.countryCode) return true;
  if (REGION_CODES[candidate.countryCode]?.[hint] === candidate.regionKey) return true;
  if (candidate.countryKey.startsWith(hint)) return true;
  return candidate.regionKey !== null && candidate.regionKey.startsWith(hint);
}

/**
 * Orders prefix matches: exact names first, then cities whose own name
 * starts with what was typed, then ones found by an alternate name; within
 * each, the bigger city first. Hints after a comma ("Manchester, NH") keep
 * only the cities they fit. One city appears once.
 */
export function rankPlaces(candidates: PlaceCandidate[], query: PlaceQuery, limit = MAX_SUGGESTIONS): PlaceCandidate[] {
  const seen = new Set<number>();
  return candidates
    .filter((c) => query.hints.every((hint) => fitsHint(c, hint)))
    .map((c) => ({ c, tier: matchTier(c, query.name) }))
    .sort((a, b) => a.tier - b.tier || b.c.population - a.c.population || a.c.id - b.c.id)
    .map(({ c }) => c)
    .filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)))
    .slice(0, limit);
}
