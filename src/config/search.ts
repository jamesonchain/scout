/** Radius 0 searches the whole place the location names: a city, region or country. */
export const WHOLE_AREA_KM = 0;

/** Search radius choices in kilometres; 0 is the whole area. */
export const RADIUS_OPTIONS_KM = [WHOLE_AREA_KM, 5, 10, 25, 50] as const;
export const DEFAULT_RADIUS_KM = 10;

/** "Whole area" or "10 km", for the radius picker and search summaries. */
export function radiusLabel(km: number): string {
  return km === WHOLE_AREA_KM ? "Whole area" : `${km} km`;
}

/** Guards against runaway usage: each search makes paid provider calls. */
export const SEARCH_LIMITS = {
  /** Searches queued or running at once in one workspace. */
  activePerWorkspace: 3,
  /** Searches started per workspace in a rolling 24 hours. */
  perDay: 30,
} as const;
