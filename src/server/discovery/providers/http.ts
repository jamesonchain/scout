import { siteConfig } from "@/config/site";

/**
 * Identifies Scout to free public APIs (Nominatim, Overpass), whose usage
 * policies require a descriptive User-Agent with a way to reach the operator.
 */
export const DISCOVERY_USER_AGENT = `${siteConfig.name}Discovery/1.0 (+${siteConfig.url})`;

/** The subset of `fetch` the providers use, so tests can pass a stub. */
export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** A provider call failed in a way the run can recover from. */
export class ProviderError extends Error {
  constructor(
    readonly provider: string,
    message: string,
    readonly status?: number,
  ) {
    super(`${provider}: ${message}`);
    this.name = "ProviderError";
  }
}
