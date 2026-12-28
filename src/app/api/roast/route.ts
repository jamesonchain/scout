import * as Sentry from "@sentry/nextjs";
import { z } from "zod";
import { env } from "@/env";
import { isOfflineE2e } from "@/lib/offline-e2e";
import { RATE_LIMITS } from "@/config/rate-limits";
import { clientIp } from "@/lib/rate-limit";
import { normalizeRoastUrl } from "@/lib/roast";
import { fixtureScanServices } from "@/server/e2e/fixture-services";
import { getContextDev, recordContextDevCost } from "@/server/providers/context-dev";
import { consumeRateLimit } from "@/server/rate-limit";
import { roastWebsite, type RoastDeps } from "@/server/roast/roast";
import { fetchHtml } from "@/server/scan/checks/fetch-html";
import { checkLinks } from "@/server/scan/checks/links";
import { isPublicHost } from "@/server/scan/checks/public-host";
import { checkSecurity } from "@/server/scan/checks/security";
import { runPageSpeed } from "@/server/scan/pagespeed/client";
import { ScanError } from "@/server/scan/pipeline";
import { scrapeHtmlOnly } from "@/server/scan/providers/context-dev";

const body = z.object({ url: z.string().max(500) });

function hoursFrom(seconds: number): string {
  const hours = Math.max(1, Math.ceil(seconds / 3600));
  return hours === 1 ? "an hour" : `${hours} hours`;
}

const error = (message: string, status: number, headers?: HeadersInit) =>
  Response.json({ error: message }, { status, headers });

async function services(): Promise<Omit<RoastDeps, "reserveScrape" | "onCost" | "now">> {
  if (isOfflineE2e()) {
    const fixtures = await fixtureScanServices();
    return {
      fetchHtml: fixtures.fetchHtml,
      scrapeHtml: (url) => scrapeHtmlOnly(fixtures.contextDev!, url),
      pageSpeed: (url) => fixtures.pageSpeed(url, "mobile"),
      security: fixtures.security,
      links: fixtures.links,
      isPublicHost: fixtures.isPublicHost,
    };
  }
  const contextDev = getContextDev();
  return {
    fetchHtml: (url) => fetchHtml(url),
    scrapeHtml: contextDev ? (url) => scrapeHtmlOnly(contextDev, url) : null,
    pageSpeed: (url) =>
      runPageSpeed({
        url,
        strategy: "mobile",
        categories: ["performance", "accessibility", "best-practices", "seo"],
        apiKey: env.PAGESPEED_API_KEY,
      }),
    security: (host) => checkSecurity(host),
    links: (urls) => checkLinks(urls),
    isPublicHost: (host) => isPublicHost(host),
  };
}

/**
 * "Roast my website" on the home page: POST { url } and get the homepage's
 * website health and its top three issues in plain words. Each visitor gets
 * five a day, all visitors 300, and Context.dev is used only within a small
 * daily credit budget. Nothing about the site is stored.
 */
export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  const url = parsed.success ? normalizeRoastUrl(parsed.data.url) : null;
  if (!url) return error("Enter a website address, like example.com.", 400);

  for (const [name, id] of [
    ["roastIp", clientIp(request.headers)],
    ["roastDaily", "all"],
  ] as const) {
    const limit = await consumeRateLimit(name, id);
    if (!limit.allowed) {
      const message =
        name === "roastIp"
          ? `That's your ${RATE_LIMITS.roastIp.limit} roasts for today. Come back in ${hoursFrom(limit.retryAfterSeconds)}.`
          : "The roaster is resting after a busy day. Try again tomorrow.";
      return error(message, 429, { "retry-after": String(limit.retryAfterSeconds) });
    }
  }

  try {
    const result = await roastWebsite(url, {
      ...(await services()),
      reserveScrape: async () => (await consumeRateLimit("roastContextDev", "all")).allowed,
      onCost: (operation, credits) => recordContextDevCost({ operation, credits, referenceType: "roast" }),
      now: () => new Date(),
    });
    return Response.json(result, { headers: { "cache-control": "no-store" } });
  } catch (cause) {
    if (cause instanceof ScanError) return error(cause.message, 422);
    Sentry.captureException(cause, { tags: { area: "roast" } });
    return error("The roast didn't finish. Please try again in a minute.", 500);
  }
}
