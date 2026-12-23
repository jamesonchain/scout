/**
 * Time limits for the host. Scout runs on Netlify, where a function stops
 * after 60 seconds and the limit cannot be raised. Each Inngest step is one
 * function call, so every external call has to finish well inside it.
 */

/** Netlify's synchronous function limit, in seconds. */
export const FUNCTION_LIMIT_SECONDS = 60;

/** The longest one external call (Context.dev, PageSpeed, Gemini) may take. */
export const EXTERNAL_CALL_TIMEOUT_MS = 45_000;

/**
 * Inngest runs several quick steps in one request (checkpointing) and stops
 * starting new ones after this long, so a slow step that starts just before
 * the cut off still ends inside the function limit.
 */
export const INNGEST_CHECKPOINT_SECONDS = 8;

/**
 * The time limit Scout asks providers that take one (Context.dev) to stop
 * at, so they answer with a timeout error before Scout gives up on them.
 */
export const PROVIDER_TIME_LIMIT_MS = 40_000;

/** A progress stream closes after this long; the browser reconnects. */
export const STREAM_LIMIT_MS = 50_000;
