import type { StepRunner } from "@/server/discovery/pipeline";
import type { ContextDevClient } from "@/server/providers/context-dev";
import type { FileStorage } from "@/server/storage/types";
import { dropBlockedMeasurements } from "./blocked";
import { extractHtmlSignals } from "./html/signals";
import { checkKeyPages, homepageOnly } from "./pages";
import { captureMobile, lookupBrand, scrapeHtmlOnly, scrapePage } from "./providers/context-dev";
import { imageExtension } from "./providers/data-url";
import { scoreScan } from "./scoring";
import type {
  BrandData,
  HtmlSignals,
  ListingSignals,
  LinkCheckResult,
  PageSpeedResult,
  ScoreResult,
  SecurityResult,
  SitePages,
} from "./types";

export class ScanError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScanError";
  }
}

export const SITE_UNREACHABLE =
  "We couldn't load this website. It may be down, blocking automated visits, or no longer exist.";

export type ScanDeps = {
  step: StepRunner;
  contextDev: ContextDevClient | null;
  /** Fetches raw HTML directly, used when Context.dev is unavailable or fails. */
  fetchHtml: (url: string) => Promise<{ html: string; finalUrl: string } | null>;
  pageSpeed: (url: string, strategy: "mobile" | "desktop") => Promise<PageSpeedResult>;
  security: (host: string) => Promise<SecurityResult>;
  links: (urls: string[]) => Promise<LinkCheckResult>;
  isPublicHost: (host: string) => Promise<boolean>;
  storage: Pick<FileStorage, "put">;
  onCost: (operation: string, credits: number) => Promise<void>;
  /**
   * How to read the key pages the homepage links to before reporting that
   * the site has no form, booking, ordering or tap to call: robots.txt and a
   * wait. Null reads the homepage only.
   */
  keyPages?: { fetchRobots: (origin: string) => Promise<string | null>; sleep: (ms: number) => Promise<void> } | null;
  /** Whether to look up the brand kit too. Scans pass false: kits load when a lead page opens. */
  fetchBrand: boolean;
  now: () => Date;
};

export type ScanKeys = {
  desktop: string | null;
  mobile: string | null;
  html: string | null;
  markdown: string | null;
};

export type ScanOutput = {
  finalUrl: string;
  html: HtmlSignals | null;
  mobile: PageSpeedResult | null;
  desktop: PageSpeedResult | null;
  security: SecurityResult | null;
  links: LinkCheckResult | null;
  brand: BrandData | null;
  /** The homepage and the key pages Scout read; null when no page loaded. */
  pages: SitePages | null;
  keys: ScanKeys;
  score: ScoreResult;
  warnings: string[];
};

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));
const encoder = new TextEncoder();

/**
 * Scans one website. Context.dev calls run one after another, because the
 * account allows two at a time and parallel calls are billed at double
 * rate; PageSpeed runs alongside them. Every external call is its own step,
 * so a retry never repeats a paid call that already succeeded. Throws a
 * ScanError only when nothing at all could be loaded.
 */
export async function runScanPipeline(
  input: { scanId: string; url: string; domain: string; listing?: ListingSignals | null },
  deps: ScanDeps,
): Promise<ScanOutput> {
  const { step } = deps;
  const warnings: string[] = [];
  const prefix = `scans/${input.scanId}`;
  const host = new URL(input.url).hostname;

  const page = async () => {
    const scraped = deps.contextDev
      ? await step("scrape-page", async () => {
          try {
            const result = await scrapePage(deps.contextDev!, input.url);
            await deps.onCost("scan_scrape", result.credits);
            const keys: ScanKeys = { desktop: null, mobile: null, html: `${prefix}/page.html`, markdown: null };
            await deps.storage.put(keys.html!, encoder.encode(result.html), "text/html; charset=utf-8");
            if (result.markdown) {
              keys.markdown = `${prefix}/page.md`;
              await deps.storage.put(keys.markdown, encoder.encode(result.markdown), "text/markdown; charset=utf-8");
            }
            if (result.screenshot) {
              keys.desktop = `${prefix}/desktop.${imageExtension(result.screenshot.contentType)}`;
              await deps.storage.put(keys.desktop, result.screenshot.bytes, result.screenshot.contentType);
            }
            const signals = extractHtmlSignals(result.html, result.finalUrl, deps.now());
            return { ok: true as const, finalUrl: result.finalUrl, signals, keys };
          } catch (error) {
            return { ok: false as const, error: message(error) };
          }
        })
      : null;
    if (scraped?.ok) return scraped;
    if (scraped) warnings.push(`scrape: ${scraped.error}`);

    // No Context.dev, or it could not render the page: read the raw HTML ourselves.
    return step("fetch-html", async () => {
      if (!(await deps.isPublicHost(host))) return null;
      const fetched = await deps.fetchHtml(input.url).catch(() => null);
      if (!fetched) return null;
      const keys: ScanKeys = { desktop: null, mobile: null, html: `${prefix}/page.html`, markdown: null };
      await deps.storage.put(keys.html!, encoder.encode(fetched.html), "text/html; charset=utf-8");
      return {
        ok: true as const,
        finalUrl: fetched.finalUrl,
        signals: extractHtmlSignals(fetched.html, fetched.finalUrl, deps.now()),
        keys,
      };
    });
  };

  const contextDevWork = async () => {
    const loaded = await page();
    let mobileKey: string | null = null;
    let brand: BrandData | null = null;
    let pages: SitePages | null = null;
    if (deps.contextDev && loaded) {
      const shot = await step("mobile-screenshot", async () => {
        try {
          const result = await captureMobile(deps.contextDev!, loaded.finalUrl);
          await deps.onCost("scan_mobile_screenshot", result.credits);
          if (!result.screenshot) return { key: null, error: null };
          const key = `${prefix}/mobile.${imageExtension(result.screenshot.contentType)}`;
          await deps.storage.put(key, result.screenshot.bytes, result.screenshot.contentType);
          return { key, error: null };
        } catch (error) {
          return { key: null, error: message(error) };
        }
      });
      mobileKey = shot.key;
      if (shot.error) warnings.push(`mobile screenshot: ${shot.error}`);
    }
    if (loaded) {
      pages = deps.keyPages
        ? await checkKeyPages(
            { url: loaded.finalUrl, signals: loaded.signals },
            {
              step,
              fetchHtml: deps.fetchHtml,
              fetchRobots: deps.keyPages.fetchRobots,
              render: deps.contextDev ? (url) => scrapeHtmlOnly(deps.contextDev!, url) : null,
              isPublicHost: deps.isPublicHost,
              onCost: deps.onCost,
              sleep: deps.keyPages.sleep,
              now: deps.now,
            },
          )
        : homepageOnly(loaded.finalUrl, loaded.signals);
    }
    if (deps.contextDev && deps.fetchBrand) {
      const lookup = await step("brand", async () => {
        try {
          const result = await lookupBrand(deps.contextDev!, input.domain);
          await deps.onCost("scan_brand", result.credits);
          return { brand: result.brand, error: null };
        } catch (error) {
          return { brand: null, error: message(error) };
        }
      });
      brand = lookup.brand;
      if (lookup.error) warnings.push(`brand: ${lookup.error}`);
    }
    return { loaded, mobileKey, brand, pages };
  };

  const runPageSpeed = async (strategy: "mobile" | "desktop") => {
    const run = await step(`pagespeed-${strategy}`, async () => {
      try {
        return { result: await deps.pageSpeed(input.url, strategy), error: null };
      } catch (error) {
        return { result: null, error: message(error) };
      }
    });
    if (run.error) warnings.push(`pagespeed ${strategy}: ${run.error}`);
    return run.result;
  };

  const [{ loaded, mobileKey, brand, pages }, mobile, desktop] = await Promise.all([
    contextDevWork(),
    runPageSpeed("mobile"),
    runPageSpeed("desktop"),
  ]);

  if (!loaded && !mobile && !desktop) throw new ScanError(SITE_UNREACHABLE);

  const finalUrl = loaded?.finalUrl ?? mobile?.finalUrl ?? input.url;
  const checks = await step("site-checks", async () => {
    const finalHost = new URL(finalUrl).hostname;
    if (!(await deps.isPublicHost(finalHost))) return { security: null, links: null };
    const [security, links] = await Promise.all([
      deps.security(finalHost).catch(() => null),
      loaded?.signals.internalLinks.length ? deps.links(loaded.signals.internalLinks).catch(() => null) : null,
    ]);
    return { security, links };
  });

  // A page loaded in a browser while PageSpeed or our own checks hit bot protection: ignore the wall.
  const measured = dropBlockedMeasurements({
    renderedUrl: loaded?.finalUrl ?? null,
    mobile,
    desktop,
    security: checks.security,
    links: checks.links,
  });
  warnings.push(...measured.warnings);

  const score = scoreScan({
    url: finalUrl,
    html: loaded?.signals ?? null,
    mobile: measured.mobile,
    desktop: measured.desktop,
    security: measured.security,
    links: measured.links,
    now: deps.now(),
    listing: input.listing ?? null,
    pages,
  });

  return {
    finalUrl,
    html: loaded?.signals ?? null,
    mobile: measured.mobile,
    desktop: measured.desktop,
    security: measured.security,
    links: measured.links,
    brand,
    pages,
    keys: { ...(loaded?.keys ?? { desktop: null, html: null, markdown: null }), mobile: mobileKey },
    score,
    warnings,
  };
}
