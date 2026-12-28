import { describe, expect, it, vi } from "vitest";
import { parsePageSpeed } from "@/server/scan/pagespeed/parse";
import { ScanError } from "@/server/scan/pipeline";
import psiMobile from "@/server/scan/__fixtures__/psi-mobile.json";
import scrape from "@/server/scan/__fixtures__/scrape-desktop.json";
import { roastWebsite, type RoastDeps } from "./roast";

const URL = "https://www.a-denverroofing.com/";
const page = { html: scrape.html.data, finalUrl: scrape.url };

function deps(overrides: Partial<RoastDeps> = {}): RoastDeps {
  return {
    fetchHtml: async () => page,
    scrapeHtml: vi.fn(async () => ({ ...page, credits: 1 })),
    reserveScrape: vi.fn(async () => true),
    pageSpeed: async () => parsePageSpeed(psiMobile, "mobile"),
    security: async () => ({ https: true, redirectsToHttps: true, finalUrl: scrape.url, error: null }),
    links: async (urls) => ({ checked: Math.min(urls.length, 20), broken: [] }),
    isPublicHost: async () => true,
    onCost: vi.fn(async () => undefined),
    now: () => new Date("2026-12-28T12:00:00Z"),
    ...overrides,
  };
}

describe("roastWebsite", () => {
  it("scores the homepage with Scout's scoring and gives three plain issues, for free", async () => {
    const d = deps();
    const result = await roastWebsite(URL, d);
    expect(result.host).toBe("a-denverroofing.com");
    expect(result.health).toBeGreaterThan(0);
    expect(result.health).toBeLessThanOrEqual(100);
    expect(result.speedTested).toBe(true);
    expect(result.issues).toHaveLength(3);
    for (const issue of result.issues) {
      expect(issue.title.length).toBeGreaterThan(3);
      expect(issue.description.length).toBeGreaterThan(10);
    }
    expect(d.scrapeHtml).not.toHaveBeenCalled();
    expect(d.onCost).not.toHaveBeenCalled();
  });

  it("scrapes with Context.dev only when the site blocks a direct fetch, and records the cost", async () => {
    const d = deps({ fetchHtml: async () => null });
    await roastWebsite(URL, d);
    expect(d.reserveScrape).toHaveBeenCalledOnce();
    expect(d.scrapeHtml).toHaveBeenCalledOnce();
    expect(d.onCost).toHaveBeenCalledWith("roast_scrape", 1);
  });

  it("never scrapes once the day's Context.dev budget is spent", async () => {
    const d = deps({ fetchHtml: async () => null, reserveScrape: vi.fn(async () => false) });
    const result = await roastWebsite(URL, d);
    expect(d.scrapeHtml).not.toHaveBeenCalled();
    // PageSpeed alone still gives a result.
    expect(result.speedTested).toBe(true);
  });

  it("still answers when PageSpeed is slow, from the page alone", async () => {
    const d = deps({ pageSpeed: () => new Promise(() => undefined), timeouts: { pageSpeed: 20 } });
    const result = await roastWebsite(URL, d);
    expect(result.speedTested).toBe(false);
    expect(result.issues.length).toBeGreaterThan(0);
  });

  it("fails with the scan's message when nothing loads", async () => {
    const d = deps({
      fetchHtml: async () => null,
      scrapeHtml: null,
      pageSpeed: async () => {
        throw new Error("FAILED_DOCUMENT_REQUEST");
      },
    });
    await expect(roastWebsite(URL, d)).rejects.toBeInstanceOf(ScanError);
  });

  it("never fetches a private address", async () => {
    const fetchHtml = vi.fn(async () => page);
    const d = deps({ isPublicHost: async () => false, fetchHtml, pageSpeed: async () => Promise.reject(new Error("x")) });
    await expect(roastWebsite(URL, d)).rejects.toBeInstanceOf(ScanError);
    expect(fetchHtml).not.toHaveBeenCalled();
  });
});
