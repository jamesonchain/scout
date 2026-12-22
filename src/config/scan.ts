/** How long a finished scan is reused for the same domain, across all workspaces. */
export const SCAN_CACHE_DAYS = 14;

/** Brand kits change rarely; refresh at most this often to save brand lookups (10 credits). */
export const BRAND_KIT_MAX_AGE_DAYS = 90;

/** A queued scan the job runner has not picked up after this long runs in the app instead. */
export const SCAN_QUEUE_RESCUE_AFTER_MS = 45_000;

/** A running scan older than this is treated as stuck and can be started again. */
export const SCAN_STALE_AFTER_MS = 15 * 60_000;

/** Most leads one bulk scan request can include. */
export const MAX_BULK_SCAN = 50;

export const DAY_MS = 24 * 60 * 60 * 1000;
