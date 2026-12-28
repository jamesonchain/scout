import { placeKey } from "./normalize";

/**
 * Reads GeoNames' dump files (https://download.geonames.org/export/dump/,
 * CC BY 4.0): cities5000.txt, admin1CodesASCII.txt and countryInfo.txt.
 * Pure, so the seed script and the tests read the same way.
 */

/** Feature codes that aren't a city someone would search: city sections, historical, abandoned and destroyed places. */
const SKIPPED_FEATURES = new Set(["PPLX", "PPLH", "PPLQ", "PPLW", "PPLCH"]);

/** Most alternate names kept per city: enough for "Bombay" or "Peking", not every language's spelling. */
export const MAX_ALTERNATE_NAMES = 12;

export type CityKeyKind = "name" | "alternate";

export type CityRecord = {
  id: number;
  name: string;
  asciiName: string;
  alternateNames: string[];
  region: string | null;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  population: number;
  /** Search keys: the name and ASCII name, then alternate names. */
  keys: { key: string; kind: CityKeyKind }[];
};

const lines = (text: string) => text.split(/\r?\n/).filter((line) => line && !line.startsWith("#"));

/** ISO code → country name, from countryInfo.txt. */
export function parseCountries(text: string): Map<string, string> {
  return new Map(lines(text).map((line) => line.split("\t")).map((cols) => [cols[0]!, cols[4]!]));
}

/** "GB.ENG" → "England", from admin1CodesASCII.txt. */
export function parseAdmin1(text: string): Map<string, string> {
  return new Map(lines(text).map((line) => line.split("\t")).map((cols) => [cols[0]!, cols[1]!]));
}

/** One city per line of cities5000.txt, skipping what isn't a searchable city. */
export function parseCities(text: string, admin1: Map<string, string>, countries: Map<string, string>): CityRecord[] {
  const cities: CityRecord[] = [];
  for (const line of lines(text)) {
    const cols = line.split("\t");
    const [id, name, asciiName, alternates, lat, lng, , feature, countryCode, , admin1Code] = cols;
    const population = Number(cols[14]);
    const country = countries.get(countryCode ?? "");
    if (!id || !name || !countryCode || !country || SKIPPED_FEATURES.has(feature ?? "")) continue;

    const keys = new Map<string, CityKeyKind>();
    for (const own of [name, asciiName ?? ""]) {
      const key = placeKey(own);
      if (key) keys.set(key, "name");
    }
    const alternateNames: string[] = [];
    for (const alternate of (alternates ?? "").split(",")) {
      if (alternateNames.length >= MAX_ALTERNATE_NAMES) break;
      const key = placeKey(alternate);
      // Only Latin script spellings, which is what the search box is typed in; codes like "MAN" are skipped.
      if (!key || key.length < 2 || alternate.length > 50 || /^[A-Z0-9]{2,4}$/.test(alternate) || keys.has(key)) continue;
      keys.set(key, "alternate");
      alternateNames.push(alternate.trim());
    }

    cities.push({
      id: Number(id),
      name,
      asciiName: asciiName || name,
      alternateNames,
      region: admin1.get(`${countryCode}.${admin1Code}`) ?? null,
      country,
      countryCode,
      latitude: Number(lat),
      longitude: Number(lng),
      population: Number.isFinite(population) ? population : 0,
      keys: [...keys].map(([key, kind]) => ({ key, kind })),
    });
  }
  return cities;
}
