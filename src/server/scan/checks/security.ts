import { DISCOVERY_USER_AGENT, type FetchLike } from "@/server/discovery/providers/http";
import type { SecurityResult } from "../types";

const TIMEOUT_MS = 15_000;

async function visit(url: string, fetchImpl: FetchLike) {
  const response = await fetchImpl(url, {
    redirect: "follow",
    headers: { "user-agent": DISCOVERY_USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  await response.body?.cancel().catch(() => undefined);
  return response;
}

function reason(error: unknown): string {
  const cause = (error as { cause?: { code?: string; message?: string } })?.cause;
  return cause?.code ?? cause?.message ?? (error instanceof Error ? error.message : "Request failed");
}

/**
 * Checks that the site loads over HTTPS with a valid certificate, and that
 * the plain http:// address sends visitors to the secure one. Runtime fetch
 * rejects invalid certificates, so a failed https request means no working
 * HTTPS for a visitor either.
 */
export async function checkSecurity(host: string, fetchImpl: FetchLike = fetch): Promise<SecurityResult> {
  let https = false;
  let finalUrl: string | null = null;
  let error: string | null = null;
  try {
    const response = await visit(`https://${host}/`, fetchImpl);
    https = response.status < 500 && (!response.url || response.url.startsWith("https:"));
    finalUrl = response.url || `https://${host}/`;
  } catch (e) {
    error = reason(e);
  }

  let redirectsToHttps: boolean | null = null;
  try {
    const response = await visit(`http://${host}/`, fetchImpl);
    redirectsToHttps = response.url ? response.url.startsWith("https:") : null;
    finalUrl ??= response.url || null;
  } catch {
    redirectsToHttps = null;
  }

  return { https, redirectsToHttps: https ? redirectsToHttps : false, finalUrl, error };
}
