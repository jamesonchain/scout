/** Letters NFKD leaves alone that people type without their accent. */
const FOLD: Record<string, string> = { ø: "o", æ: "ae", œ: "oe", ß: "ss", ł: "l", đ: "d", ð: "d", þ: "th", ı: "i", ħ: "h" };

/**
 * The search key of a place name: lower case, accents and punctuation gone,
 * single spaces. "São Paulo" and "sao paulo" are both "sao paulo"; "Saint-Étienne"
 * is "saint etienne". Seeded keys and typed queries both go through this.
 */
export function placeKey(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[øæœßłđðþıħ]/g, (c) => FOLD[c] ?? c)
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Ways people write a country that aren't its name or code. */
export const COUNTRY_ALIASES: Record<string, string> = {
  uk: "GB",
  "great britain": "GB",
  britain: "GB",
  england: "GB",
  scotland: "GB",
  wales: "GB",
  usa: "US",
  "united states of america": "US",
  america: "US",
  uae: "AE",
  "ivory coast": "CI",
  holland: "NL",
};

export type PlaceQuery = {
  /** The place name typed before the first comma, as a key. */
  name: string;
  /** What came after it ("England", "UK", "NH"), as keys, to narrow the match. */
  hints: string[];
};

/** "Manchester, UK" → { name: "manchester", hints: ["uk"] }. */
export function parsePlaceQuery(text: string): PlaceQuery {
  const [first = "", ...rest] = text.split(",");
  return { name: placeKey(first), hints: rest.map(placeKey).filter(Boolean) };
}

/** Typing starts suggesting from this many letters. */
export const MIN_QUERY_LENGTH = 2;
