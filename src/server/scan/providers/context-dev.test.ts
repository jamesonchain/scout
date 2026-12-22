import { describe, expect, it, vi } from "vitest";
import type { ContextDevClient } from "@/server/providers/context-dev";
import brand from "../__fixtures__/brand.json";
import desktop from "../__fixtures__/scrape-desktop.json";
import mobile from "../__fixtures__/scrape-mobile.json";
import { captureMobile, lookupBrand, MOBILE_VIEWPORT, scrapePage } from "./context-dev";

function client(overrides: { scrape?: unknown; lookup?: unknown }) {
  return {
    web: { scrape: vi.fn().mockResolvedValue(overrides.scrape) },
    brand: { lookup: vi.fn().mockResolvedValue(overrides.lookup) },
    search: vi.fn(),
  } as unknown as ContextDevClient & {
    web: { scrape: ReturnType<typeof vi.fn> };
    brand: { lookup: ReturnType<typeof vi.fn> };
  };
}

describe("scrapePage", () => {
  it("returns html, markdown and a decoded screenshot", async () => {
    const result = await scrapePage(client({ scrape: desktop }), "https://a-denverroofing.com/");
    expect(result.finalUrl).toBe("https://www.a-denverroofing.com/");
    expect(result.html.length).toBeGreaterThan(1000);
    expect(result.markdown).toContain("Roofing");
    expect(result.screenshot?.contentType).toBe("image/jpeg");
    expect(result.credits).toBe(1);
  });

  it("asks for a desktop viewport with popups dismissed", async () => {
    const c = client({ scrape: desktop });
    await scrapePage(c, "https://a.com/");
    expect(c.web.scrape.mock.calls[0][0]).toMatchObject({
      formats: { html: true, markdown: true, screenshot: true },
      sharedParams: { viewport: { width: 1440, height: 900 }, dismissCookies: true },
    });
  });

  it("throws when the page could not be loaded", async () => {
    const failed = { url: "https://a.com/", html: { success: false, message: "Navigation timeout" }, key_metadata: { credits_consumed: 1 } };
    await expect(scrapePage(client({ scrape: failed }), "https://a.com/")).rejects.toThrow("Navigation timeout");
  });

  it("keeps the html when the screenshot failed", async () => {
    const partial = { ...desktop, screenshot: { success: false, message: "timeout" } };
    expect((await scrapePage(client({ scrape: partial }), "https://a.com/")).screenshot).toBeNull();
  });
});

describe("captureMobile", () => {
  it("uses a phone viewport", async () => {
    const c = client({ scrape: mobile });
    const result = await captureMobile(c, "https://a.com/");
    expect(c.web.scrape.mock.calls[0][0].sharedParams.viewport).toEqual(MOBILE_VIEWPORT);
    expect(result.screenshot?.bytes.byteLength).toBeGreaterThan(0);
    expect(result.credits).toBe(1);
  });
});

describe("lookupBrand", () => {
  it("parses the brand and reports credits", async () => {
    const c = client({ lookup: brand });
    const result = await lookupBrand(c, "a-denverroofing.com");
    expect(c.brand.lookup).toHaveBeenCalledWith({ type: "by_domain", domain: "a-denverroofing.com" });
    expect(result.brand?.name).toBe("A-Denver Roofing");
    expect(result.credits).toBe(20);
  });
});
