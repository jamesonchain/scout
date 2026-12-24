/**
 * Whether the first run tour was finished or skipped, kept in a cookie so it
 * shows once per browser. Not a secret and not httpOnly: the tour reads it.
 */
export const TOUR_COOKIE = "scout_tour";
const YEAR_SECONDS = 365 * 24 * 60 * 60;

/** Asks the tour to start again, from Help. */
export const REPLAY_TOUR_EVENT = "scout:replay-tour";

/** True when document.cookie says the tour is done. */
export function isTourDone(cookies: string): boolean {
  return cookies.split(";").some((part) => part.trim() === `${TOUR_COOKIE}=done`);
}

/** The Set-Cookie string that marks the tour done for a year. */
export function tourDoneCookie(): string {
  return `${TOUR_COOKIE}=done; path=/; max-age=${YEAR_SECONDS}; samesite=lax`;
}
