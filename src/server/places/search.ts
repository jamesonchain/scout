import "server-only";
import { eq, sql } from "drizzle-orm";
import { cacheLife } from "next/cache";
import { db } from "@/db";
import { cities, cityNames } from "@/db/schema/cities";
import { MIN_QUERY_LENGTH, type PlaceQuery, parsePlaceQuery, placeKey, splitTrailingHint } from "@/lib/places/normalize";
import { EXACT_ALTERNATE_MIN, matchTier, type Place, type PlaceCandidate, placeLabel, rankPlaces } from "@/lib/places/rank";
import type { GeocodedLocation } from "@/server/discovery/types";

/** Candidates read per query before ranking; more when a hint after the comma will filter them. */
const CANDIDATES = 40;
const CANDIDATES_WITH_HINTS = 300;

const toPlace = (row: typeof cities.$inferSelect): Place => ({
  id: row.id,
  name: row.name,
  region: row.region,
  country: row.countryName,
  countryCode: row.countryCode,
  latitude: row.latitude,
  longitude: row.longitude,
  population: row.population,
});

/**
 * Cities with a search key starting with `name`, exact names and bigger
 * cities first. The prefix index on city_names reads only matching keys.
 */
async function candidates(name: string, limit: number): Promise<PlaceCandidate[]> {
  const rows = await db
    .select({ city: cities, matched: sql<string[]>`array_agg(${cityNames.key})` })
    .from(cityNames)
    .innerJoin(cities, eq(cities.id, cityNames.cityId))
    // Keys hold only a-z, 0-9 and spaces (placeKey), so the pattern needs no escaping.
    .where(sql`${cityNames.key} like ${`${name}%`}`)
    .groupBy(cities.id)
    .orderBy(
      // The same order as rankPlaces, so the best candidates are the ones read.
      name.length >= EXACT_ALTERNATE_MIN
        ? sql`bool_or(${cityNames.key} = ${name}) desc`
        : sql`bool_or(${cityNames.key} = ${name} and ${cityNames.kind} = 'name') desc`,
      sql`bool_or(${cityNames.kind} = 'name') desc`,
      sql`${cities.population} desc`,
    )
    .limit(limit);
  return rows.map(({ city, matched }) => ({
    ...toPlace(city),
    nameKeys: [...new Set([placeKey(city.name), placeKey(city.asciiName)])],
    matchedKeys: matched,
    regionKey: city.region ? placeKey(city.region) : null,
    countryKey: placeKey(city.countryName),
  }));
}

const strip = (c: PlaceCandidate): Place => ({
  id: c.id,
  name: c.name,
  region: c.region,
  country: c.country,
  countryCode: c.countryCode,
  latitude: c.latitude,
  longitude: c.longitude,
  population: c.population,
});

async function ranked(query: PlaceQuery, limit?: number): Promise<{ query: PlaceQuery; found: PlaceCandidate[] }> {
  const found = rankPlaces(await candidates(query.name, query.hints.length > 0 ? CANDIDATES_WITH_HINTS : CANDIDATES), query, limit);
  if (found.length > 0) return { query, found };
  // "manchester uk": no city is called that, so read "uk" as a hint.
  const split = splitTrailingHint(query);
  return split ? ranked(split, limit) : { query, found };
}

/** Up to 8 suggestions for what was typed: "man", "Manchester, NH", "sao". */
export async function searchPlaces(text: string): Promise<Place[]> {
  const query = parsePlaceQuery(text);
  if (query.name.length < MIN_QUERY_LENGTH) return [];
  return (await ranked(query)).found.map(strip);
}

/**
 * searchPlaces, cached for a day by its normalized text, so the common
 * prefixes ("lo", "man", "lagos") are answered without a query.
 */
export async function cachedSearchPlaces(normalized: string): Promise<Place[]> {
  "use cache";
  cacheLife("days");
  return searchPlaces(normalized);
}

/** The city a search was started with, by its GeoNames id. */
export async function getPlace(id: number): Promise<Place | null> {
  const [row] = await db.select().from(cities).where(eq(cities.id, id)).limit(1);
  return row ? toPlace(row) : null;
}

/** A city as the discovery pipeline's location: its point, searched by radius. */
export function placeLocation(place: Place): GeocodedLocation {
  return {
    lat: place.latitude,
    lng: place.longitude,
    label: placeLabel(place),
    city: place.name,
    region: place.region,
    country: place.country,
    countryCode: place.countryCode,
    bbox: null,
    kind: "place",
  };
}

/**
 * The city to use when someone types a place and submits without picking a
 * suggestion: the top suggestion, but only when its name is exactly what was
 * typed before the comma, so "Manchester, UK" is Manchester while "Texas" or
 * "Lagos State" are left for the geocoder, which knows regions and countries.
 */
export async function matchTypedPlace(text: string): Promise<Place | null> {
  const query = parsePlaceQuery(text);
  if (query.name.length < MIN_QUERY_LENGTH) return null;
  const result = await ranked(query, 1);
  const top = result.found[0];
  return top && matchTier(top, result.query.name) === 0 ? strip(top) : null;
}
