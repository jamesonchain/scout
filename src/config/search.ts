/** Search radius choices in kilometres. */
export const RADIUS_OPTIONS_KM = [5, 10, 25, 50] as const;
export const DEFAULT_RADIUS_KM = 10;

/** Guards against runaway usage: each search makes paid provider calls. */
export const SEARCH_LIMITS = {
  /** Searches queued or running at once in one workspace. */
  activePerWorkspace: 3,
  /** Searches started per workspace in a rolling 24 hours. */
  perDay: 30,
} as const;
