import "server-only";
import * as Sentry from "@sentry/nextjs";
import { type Place, placeLabel } from "@/lib/places/rank";
import { getPlace, matchTypedPlace } from "@/server/places/search";

export type ResolvedSearchPlace = {
  /** What the search is saved and shown as. */
  location: string;
  place: Place | null;
  /** What was typed, when Scout matched the city itself rather than the user picking it. */
  locationInput: string | null;
};

/**
 * The place a new search runs on. A city picked from the suggestions is used
 * as is. Typed text is matched to the city whose name it is ("Manchester,
 * UK"), and the search says which one it used. Anything else (a region, a
 * country, a city not in the list) is left to the geocoder when it runs.
 */
export async function resolveSearchPlace(location: string, placeId?: number | null): Promise<ResolvedSearchPlace> {
  try {
    const picked = placeId ? await getPlace(placeId) : null;
    if (picked) return { location: placeLabel(picked), place: picked, locationInput: null };

    const matched = await matchTypedPlace(location);
    if (!matched) return { location, place: null, locationInput: null };
    const label = placeLabel(matched);
    return { location: label, place: matched, locationInput: label === location ? null : location };
  } catch (error) {
    // The city list is a shortcut: when it can't be read, the geocoder still finds the place.
    Sentry.captureException(error, { tags: { area: "places" } });
    return { location, place: null, locationInput: null };
  }
}
