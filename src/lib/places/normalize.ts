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

/**
 * Short region codes people write after a city ("Manchester, NH",
 * "Toronto, ON"): US states, Canadian provinces and Australian states.
 */
export const REGION_CODES: Record<string, Record<string, string>> = {
  US: {
    al: "alabama", ak: "alaska", az: "arizona", ar: "arkansas", ca: "california", co: "colorado", ct: "connecticut",
    de: "delaware", dc: "washington d c", fl: "florida", ga: "georgia", hi: "hawaii", id: "idaho", il: "illinois",
    in: "indiana", ia: "iowa", ks: "kansas", ky: "kentucky", la: "louisiana", me: "maine", md: "maryland",
    ma: "massachusetts", mi: "michigan", mn: "minnesota", ms: "mississippi", mo: "missouri", mt: "montana",
    ne: "nebraska", nv: "nevada", nh: "new hampshire", nj: "new jersey", nm: "new mexico", ny: "new york",
    nc: "north carolina", nd: "north dakota", oh: "ohio", ok: "oklahoma", or: "oregon", pa: "pennsylvania",
    ri: "rhode island", sc: "south carolina", sd: "south dakota", tn: "tennessee", tx: "texas", ut: "utah",
    vt: "vermont", va: "virginia", wa: "washington", wv: "west virginia", wi: "wisconsin", wy: "wyoming",
  },
  CA: {
    ab: "alberta", bc: "british columbia", mb: "manitoba", nb: "new brunswick", nl: "newfoundland and labrador",
    ns: "nova scotia", on: "ontario", pe: "prince edward island", qc: "quebec", sk: "saskatchewan",
  },
  AU: { nsw: "new south wales", vic: "victoria", qld: "queensland", wa: "western australia", sa: "south australia", tas: "tasmania", act: "australian capital territory", nt: "northern territory" },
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

/**
 * Without a comma, "manchester uk" can also mean the city Manchester in the
 * UK: the same query with its last word as a hint, for when the whole text
 * matches no city name.
 */
export function splitTrailingHint(query: PlaceQuery): PlaceQuery | null {
  const words = query.name.split(" ");
  if (words.length < 2) return null;
  return { name: words.slice(0, -1).join(" "), hints: [words.at(-1)!, ...query.hints] };
}

/** Typing starts suggesting from this many letters. */
export const MIN_QUERY_LENGTH = 2;
