import { DISCOVERY_USER_AGENT, type FetchLike } from "@/server/discovery/providers/http";
import type { LinkCheckResult } from "../types";

const DEFAULT_LIMIT = 20;
const CONCURRENCY = 4;
const TIMEOUT_MS = 10_000;
/** Pages and files worth checking; skips images, downloads and feeds. */
const SKIP = /\.(jpe?g|png|gif|webp|svg|pdf|zip|mp4|mp3|docx?|xlsx?)$|\/feed\/?$|\/wp-json\/|\/xmlrpc\.php/i;

async function status(url: string, fetchImpl: FetchLike): Promise<number | null> {
  const request = async (method: "HEAD" | "GET") => {
    const response = await fetchImpl(url, {
      method,
      redirect: "follow",
      headers: { "user-agent": DISCOVERY_USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    await response.body?.cancel().catch(() => undefined);
    return response.status;
  };
  try {
    const head = await request("HEAD");
    // Many servers refuse or mishandle HEAD; confirm with GET before calling it broken.
    if (head >= 400) return await request("GET");
    return head;
  } catch {
    try {
      return await request("GET");
    } catch {
      return null;
    }
  }
}

/** Picks up to `limit` distinct pages, spread across the list. */
export function sampleLinks(links: string[], limit = DEFAULT_LIMIT): string[] {
  const candidates = [...new Set(links)].filter((link) => !SKIP.test(new URL(link).pathname));
  if (candidates.length <= limit) return candidates;
  const step = candidates.length / limit;
  return Array.from({ length: limit }, (_, i) => candidates[Math.floor(i * step)]);
}

/**
 * Checks a sample of the site's own links. A link counts as broken on a 404
 * or 410, a 5xx, or when it cannot be reached at all. 401, 403 and 429 are
 * left alone: they usually mean bot protection, not a dead page.
 */
export async function checkLinks(
  links: string[],
  fetchImpl: FetchLike = fetch,
  limit = DEFAULT_LIMIT,
): Promise<LinkCheckResult> {
  const sample = sampleLinks(links, limit);
  const broken: LinkCheckResult["broken"] = [];
  let next = 0;
  const worker = async () => {
    while (next < sample.length) {
      const url = sample[next++];
      const code = await status(url, fetchImpl);
      if (code === null || code === 404 || code === 410 || code >= 500) broken.push({ url, status: code });
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, sample.length) }, worker));
  broken.sort((a, b) => a.url.localeCompare(b.url));
  return { checked: sample.length, broken };
}
