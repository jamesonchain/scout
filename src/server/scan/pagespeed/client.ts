import { EXTERNAL_CALL_TIMEOUT_MS } from "@/config/runtime";
import type { FetchLike } from "@/server/discovery/providers/http";
import type { PageSpeedResult } from "../types";
import { PageSpeedError, parsePageSpeed } from "./parse";

const ENDPOINT = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";
/**
 * Lighthouse runs usually take 10 to 40 seconds. A slower run is stopped
 * inside the function limit; the step is then retried.
 */
const TIMEOUT_MS = EXTERNAL_CALL_TIMEOUT_MS;

export type PageSpeedCategory = "performance" | "accessibility" | "best-practices" | "seo";

export function pageSpeedUrl(input: {
  url: string;
  strategy: "mobile" | "desktop";
  categories: PageSpeedCategory[];
  apiKey?: string;
}) {
  const params = new URLSearchParams({ url: input.url, strategy: input.strategy });
  for (const category of input.categories) params.append("category", category);
  if (input.apiKey) params.set("key", input.apiKey);
  return `${ENDPOINT}?${params}`;
}

/**
 * Runs one PageSpeed Insights test. The API is free; a key raises the quota
 * from a shared pool to 25,000 tests a day. Retries once on a server error,
 * because Lighthouse fails intermittently on otherwise healthy sites.
 */
export async function runPageSpeed(
  input: { url: string; strategy: "mobile" | "desktop"; categories: PageSpeedCategory[]; apiKey?: string },
  fetchImpl: FetchLike = fetch,
): Promise<PageSpeedResult> {
  const url = pageSpeedUrl(input);
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetchImpl(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          (body as { error?: { message?: string } } | null)?.error?.message ?? `HTTP ${response.status}`;
        const error = new PageSpeedError(message, String(response.status));
        // 4xx means the page itself could not be tested; retrying will not help.
        if (response.status < 500) throw error;
        lastError = error;
        continue;
      }
      return parsePageSpeed(body, input.strategy);
    } catch (error) {
      if (error instanceof PageSpeedError && error.code && /^4\d\d$/.test(error.code)) throw error;
      lastError = error;
    }
  }
  throw lastError instanceof PageSpeedError
    ? lastError
    : new PageSpeedError(lastError instanceof Error ? lastError.message : "PageSpeed request failed.");
}
