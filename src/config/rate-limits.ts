export type RateLimitRule = {
  /** Most requests (or units, e.g. leads) allowed per window. */
  limit: number;
  windowSeconds: number;
};

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Limits on actions that cost money, send email or are open to the public.
 * Generous for real use; they stop scripts and runaway loops, not people.
 */
export const RATE_LIMITS = {
  /** Magic link and Google sign in requests from one IP address. */
  signInIp: { limit: 10, windowSeconds: 10 * MINUTE },
  /** Magic links sent to one email address, so nobody can flood an inbox. */
  signInEmail: { limit: 3, windowSeconds: 10 * MINUTE },
  /** New and rerun searches per workspace. */
  search: { limit: 20, windowSeconds: HOUR },
  /** Leads queued for scanning per workspace (a bulk scan counts each lead). */
  scan: { limit: 500, windowSeconds: HOUR },
  /** Reports and redesign previews created per workspace. */
  report: { limit: 60, windowSeconds: HOUR },
  /** AI outreach drafts per workspace. */
  outreach: { limit: 30, windowSeconds: HOUR },
  /** Team invites sent per workspace. */
  invite: { limit: 20, windowSeconds: HOUR },
  /** Checkouts and billing portal sessions started per workspace. */
  checkout: { limit: 10, windowSeconds: 10 * MINUTE },
  /** Proposal accepts from one IP address. */
  proposalAccept: { limit: 10, windowSeconds: HOUR },
  /** Report PDF downloads from one IP address. */
  reportPdf: { limit: 30, windowSeconds: 10 * MINUTE },
  /** Mockup PDF downloads from one IP address. */
  mockupPdf: { limit: 30, windowSeconds: 10 * MINUTE },
  /**
   * Calls to OpenStreetMap's Nominatim geocoder, across all of Scout. Its
   * usage policy allows one request per second.
   */
  nominatim: { limit: 1, windowSeconds: 1 },
  /**
   * City suggestions from one IP address. One per keystroke after a 150ms
   * pause, so typing a few city names stays far below it.
   */
  placeSearch: { limit: 120, windowSeconds: MINUTE },
  /** Website roasts on the home page from one IP address. */
  roastIp: { limit: 5, windowSeconds: DAY },
  /** Website roasts across all visitors, so a script can't run up PageSpeed or function time. */
  roastDaily: { limit: 300, windowSeconds: DAY },
  /**
   * Context.dev credits roasts may spend in a day, across all visitors. A
   * roast only scrapes with Context.dev when the site blocks a direct fetch
   * (1 credit, $0.002), so this caps roast spend at $0.20 a day.
   */
  roastContextDev: { limit: 100, windowSeconds: DAY },
  /** Report and proposal view pings from one IP address. */
  publicView: { limit: 120, windowSeconds: 10 * MINUTE },
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitName = keyof typeof RATE_LIMITS;
