import type { RoastResponse } from "@/lib/roast";
import { websiteHealth } from "@/lib/scores/website-health";
import { runScanPipeline, type ScanDeps } from "@/server/scan/pipeline";
import type { PageSpeedResult } from "@/server/scan/types";

/** How long each part of a roast may take, so the whole answer fits Netlify's 60 second limit. */
export const ROAST_TIMEOUTS_MS = { fetch: 12_000, scrape: 25_000, pageSpeed: 35_000, checks: 8_000 } as const;

export type RoastDeps = Pick<ScanDeps, "isPublicHost" | "now"> & {
  /** Reads the page's HTML directly. Free. */
  fetchHtml: (url: string) => Promise<{ html: string; finalUrl: string } | null>;
  /** Renders the page with Context.dev when a direct fetch is blocked. Paid, so capped. */
  scrapeHtml: ((url: string) => Promise<{ html: string; finalUrl: string; credits: number }>) | null;
  /** Takes one credit from the day's Context.dev roast budget; false once it is spent. */
  reserveScrape: () => Promise<boolean>;
  /** One mobile Lighthouse run. Free. */
  pageSpeed: (url: string) => Promise<PageSpeedResult>;
  security: ScanDeps["security"];
  links: ScanDeps["links"];
  onCost: (operation: string, credits: number) => Promise<void>;
  timeouts?: Partial<Record<keyof typeof ROAST_TIMEOUTS_MS, number>>;
};

function within<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * A quick public check of one homepage for the "Roast my website" box. It
 * runs Scout's real scan pipeline and scoring, cut down to what is free or
 * nearly free: a direct HTML fetch (Context.dev only when the site blocks it,
 * within a daily budget), one mobile PageSpeed run, and the HTTPS and link
 * checks. No screenshots, no brand kit, and nothing is stored. Throws the
 * pipeline's ScanError when the site could not be loaded at all.
 */
export async function roastWebsite(url: string, deps: RoastDeps): Promise<RoastResponse> {
  const limits = { ...ROAST_TIMEOUTS_MS, ...deps.timeouts };
  const host = new URL(url).hostname;

  const fetchHtml = async (target: string) => {
    const direct = await within(deps.fetchHtml(target), limits.fetch).catch(() => null);
    if (direct) return direct;
    if (!deps.scrapeHtml || !(await deps.reserveScrape())) return null;
    const scraped = await within(deps.scrapeHtml(target), limits.scrape).catch(() => null);
    if (!scraped) return null;
    await deps.onCost("roast_scrape", scraped.credits);
    return { html: scraped.html, finalUrl: scraped.finalUrl };
  };

  const output = await runScanPipeline(
    { scanId: "roast", url, domain: host, listing: null },
    {
      step: (_name, run) => run(),
      contextDev: null,
      fetchHtml,
      pageSpeed: (target, strategy) =>
        strategy === "mobile"
          ? within(deps.pageSpeed(target), limits.pageSpeed)
          : Promise.reject(new Error("Roasts test phones only")),
      security: (target) => within(deps.security(target), limits.checks),
      links: (urls) => within(deps.links(urls), limits.checks),
      isPublicHost: deps.isPublicHost,
      storage: { put: async () => undefined },
      onCost: deps.onCost,
      fetchBrand: false,
      now: deps.now,
    },
  );

  return {
    host: new URL(output.finalUrl).hostname.replace(/^www\./, ""),
    health: websiteHealth(output.score.categoryScores) ?? 0,
    speedTested: output.mobile !== null,
    issues: output.score.issues.slice(0, 3).map((issue) => ({ title: issue.title, description: issue.description })),
  };
}
