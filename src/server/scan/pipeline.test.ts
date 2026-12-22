import { describe, expect, it, vi } from "vitest";
import type { ContextDevClient } from "@/server/providers/context-dev";
import brand from "./__fixtures__/brand.json";
import psiDesktop from "./__fixtures__/psi-desktop.json";
import psiMobile from "./__fixtures__/psi-mobile.json";
import desktop from "./__fixtures__/scrape-desktop.json";
import mobile from "./__fixtures__/scrape-mobile.json";
import { parsePageSpeed } from "./pagespeed/parse";
import { runScanPipeline, ScanError, type ScanDeps } from "./pipeline";

const input = { scanId: "scan_1", url: "https://a-denverroofing.com/", domain: "a-denverroofing.com" };

function contextDev() {
  const scrape = vi.fn(async (params: { formats: { html?: boolean } }) => (params.formats.html ? desktop : mobile));
  const lookup = vi.fn(async () => brand);
  return { client: { web: { scrape }, brand: { lookup }, search: vi.fn() } as unknown as ContextDevClient, scrape, lookup };
}

function deps(overrides: Partial<ScanDeps> = {}): ScanDeps & { stepIds: string[]; stored: Map<string, string> } {
  const stepIds: string[] = [];
  const stored = new Map<string, string>();
  return {
    stepIds,
    stored,
    step: async (id, fn) => {
      stepIds.push(id);
      return fn();
    },
    contextDev: contextDev().client,
    fetchHtml: vi.fn(async () => null),
    pageSpeed: vi.fn(async (_url: string, strategy: "mobile" | "desktop") =>
      parsePageSpeed(strategy === "mobile" ? psiMobile : psiDesktop, strategy),
    ),
    security: vi.fn(async () => ({ https: true, redirectsToHttps: true, finalUrl: desktop.url, error: null })),
    links: vi.fn(async (urls: string[]) => ({ checked: Math.min(urls.length, 20), broken: [] })),
    isPublicHost: vi.fn(async () => true),
    storage: { put: vi.fn(async (key: string, _body: Uint8Array, type: string) => void stored.set(key, type)) },
    onCost: vi.fn(async () => undefined),
    fetchBrand: true,
    now: () => new Date("2026-12-22T00:00:00Z"),
    ...overrides,
  };
}

describe("runScanPipeline", () => {
  it("runs every check and scores the site", async () => {
    const d = deps();
    const result = await runScanPipeline(input, d);
    expect(result.finalUrl).toBe("https://www.a-denverroofing.com/");
    expect(result.html?.title).toContain("A-Denver Roofing");
    expect(result.mobile?.scores.performance).toBe(59);
    expect(result.desktop?.scores.performance).toBe(70);
    expect(result.security?.https).toBe(true);
    expect(result.links?.checked).toBe(20);
    expect(result.brand?.name).toBe("A-Denver Roofing");
    expect(result.score.opportunityScore).toBeGreaterThan(0);
    expect(result.warnings).toEqual([]);
  });

  it("stores screenshots and page copies under the scan", async () => {
    const d = deps();
    const result = await runScanPipeline(input, d);
    expect(result.keys).toEqual({
      desktop: "scans/scan_1/desktop.jpg",
      mobile: "scans/scan_1/mobile.jpg",
      html: "scans/scan_1/page.html",
      markdown: "scans/scan_1/page.md",
    });
    expect(d.stored.get("scans/scan_1/page.html")).toBe("text/html; charset=utf-8");
    expect(d.stored.get("scans/scan_1/desktop.jpg")).toBe("image/jpeg");
  });

  it("records the cost of each Context.dev call", async () => {
    const d = deps();
    await runScanPipeline(input, d);
    expect(d.onCost).toHaveBeenCalledWith("scan_scrape", 1);
    expect(d.onCost).toHaveBeenCalledWith("scan_mobile_screenshot", 1);
    expect(d.onCost).toHaveBeenCalledWith("scan_brand", 20);
  });

  it("runs each external call as its own step", async () => {
    const d = deps();
    await runScanPipeline(input, d);
    expect([...d.stepIds].sort()).toEqual(
      ["brand", "mobile-screenshot", "pagespeed-desktop", "pagespeed-mobile", "scrape-page", "site-checks"].sort(),
    );
  });

  it("never runs two Context.dev calls at once", async () => {
    let active = 0;
    let peak = 0;
    const slow = <T,>(value: T) => async () => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 5));
      active--;
      return value;
    };
    const client = {
      web: { scrape: vi.fn((p: { formats: { html?: boolean } }) => slow(p.formats.html ? desktop : mobile)()) },
      brand: { lookup: vi.fn(slow(brand)) },
      search: vi.fn(),
    } as unknown as ContextDevClient;
    await runScanPipeline(input, deps({ contextDev: client }));
    expect(peak).toBe(1);
  });

  it("skips the brand lookup when the brand kit is recent", async () => {
    const d = deps({ fetchBrand: false });
    const result = await runScanPipeline(input, d);
    expect(result.brand).toBeNull();
    expect(d.stepIds).not.toContain("brand");
  });

  it("falls back to fetching raw HTML when the scrape fails", async () => {
    const client = {
      web: { scrape: vi.fn(async () => ({ html: { success: false, message: "blocked" }, key_metadata: { credits_consumed: 1 } })) },
      brand: { lookup: vi.fn(async () => brand) },
      search: vi.fn(),
    } as unknown as ContextDevClient;
    const fetchHtml = vi.fn(async () => ({ html: desktop.html.data, finalUrl: desktop.url }));
    const result = await runScanPipeline(input, deps({ contextDev: client, fetchHtml }));
    expect(fetchHtml).toHaveBeenCalled();
    expect(result.html?.title).toContain("A-Denver Roofing");
    expect(result.keys.desktop).toBeNull();
    expect(result.warnings).toEqual(["scrape: context_dev: blocked"]);
  });

  it("works without Context.dev at all", async () => {
    const fetchHtml = vi.fn(async () => ({ html: desktop.html.data, finalUrl: desktop.url }));
    const d = deps({ contextDev: null, fetchHtml });
    const result = await runScanPipeline(input, d);
    expect(result.html).not.toBeNull();
    expect(result.brand).toBeNull();
    expect(d.onCost).not.toHaveBeenCalled();
  });

  it("scores PageSpeed alone when the page cannot be read", async () => {
    const client = {
      web: { scrape: vi.fn(async () => { throw new Error("timeout"); }) },
      brand: { lookup: vi.fn(async () => brand) },
      search: vi.fn(),
    } as unknown as ContextDevClient;
    const result = await runScanPipeline(input, deps({ contextDev: client }));
    expect(result.html).toBeNull();
    expect(result.score.categoryScores.speed).toBe(62);
    expect(result.links).toBeNull();
  });

  it("keeps going when PageSpeed fails", async () => {
    const pageSpeed = vi.fn(async () => { throw new Error("FAILED_DOCUMENT_REQUEST"); });
    const result = await runScanPipeline(input, deps({ pageSpeed }));
    expect(result.mobile).toBeNull();
    expect(result.score.categoryScores.speed).toBeUndefined();
    expect(result.warnings).toContain("pagespeed mobile: FAILED_DOCUMENT_REQUEST");
  });

  it("ignores checks that only reached the site's bot protection", async () => {
    const wall = (strategy: "mobile" | "desktop") => {
      const result = parsePageSpeed(strategy === "mobile" ? psiMobile : psiDesktop, strategy);
      return { ...result, failedAudits: [{ id: "http-status-code", title: "Error status", displayValue: null }] };
    };
    const d = deps({
      pageSpeed: vi.fn(async (_url: string, strategy: "mobile" | "desktop") => wall(strategy)),
      security: vi.fn(async () => ({ https: false, redirectsToHttps: false, finalUrl: null, error: "ECONNRESET" })),
      links: vi.fn(async (urls: string[]) => ({
        checked: Math.min(urls.length, 20),
        broken: urls.slice(0, 20).map((url) => ({ url, status: null })),
      })),
    });
    const result = await runScanPipeline(input, d);
    expect(result).toMatchObject({ mobile: null, desktop: null, security: null, links: null });
    expect(result.html?.title).toContain("A-Denver Roofing");
    expect(result.score.issues.map((issue) => issue.code)).not.toContain("error_status");
    expect(result.warnings.filter((w) => w.includes("bot protection"))).toHaveLength(4);
  });

  it("does not fetch private addresses directly", async () => {
    const d = deps({ isPublicHost: vi.fn(async () => false) });
    const result = await runScanPipeline(input, d);
    expect(d.security).not.toHaveBeenCalled();
    expect(d.links).not.toHaveBeenCalled();
    expect(result.security).toBeNull();
  });

  it("fails with a readable message when nothing loads", async () => {
    const d = deps({
      contextDev: null,
      pageSpeed: vi.fn(async () => { throw new Error("down"); }),
    });
    await expect(runScanPipeline(input, d)).rejects.toThrow(ScanError);
  });
});
