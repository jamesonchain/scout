import type { FetchLike } from "@/server/discovery/providers/http";

const TIMEOUT_MS = 20_000;
export const MAX_HTML_BYTES = 3_000_000;

/** A real browser user agent: many small-business hosts block unknown bots outright. */
const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 ScoutScan/1.0";

/**
 * Downloads a page's raw HTML, without running its scripts. The fallback
 * when Context.dev is unavailable. Stops reading after 3 MB so a huge or
 * endless response cannot exhaust memory.
 */
export async function fetchHtml(url: string, fetchImpl: FetchLike = fetch): Promise<{ html: string; finalUrl: string } | null> {
  const response = await fetchImpl(url, {
    redirect: "follow",
    headers: { "user-agent": BROWSER_UA, accept: "text/html,application/xhtml+xml" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || !/html/i.test(type) || !response.body) {
    await response.body?.cancel().catch(() => undefined);
    return null;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_HTML_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
  }
  await reader.cancel().catch(() => undefined);
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const html = new TextDecoder().decode(bytes.subarray(0, MAX_HTML_BYTES));
  return html.trim() ? { html, finalUrl: response.url || url } : null;
}
