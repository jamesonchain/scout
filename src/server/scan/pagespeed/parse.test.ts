import { describe, expect, it } from "vitest";
import desktop from "../__fixtures__/psi-desktop.json";
import mobile from "../__fixtures__/psi-mobile.json";
import { PageSpeedError, parsePageSpeed } from "./parse";

describe("parsePageSpeed", () => {
  it("reads category scores as percentages", () => {
    const result = parsePageSpeed(mobile, "mobile");
    expect(result.scores).toEqual({ performance: 59, accessibility: 89, bestPractices: 100, seo: 85 });
    expect(result.finalUrl).toBe("https://www.a-denverroofing.com/");
  });

  it("reads lab metrics, rounded", () => {
    const { metrics } = parsePageSpeed(mobile, "mobile");
    expect(metrics).toEqual({
      fcpMs: 3182,
      lcpMs: 18079,
      tbtMs: 148,
      cls: 0,
      speedIndexMs: 10986,
      ttfbMs: 772,
      totalBytes: 6571967,
    });
  });

  it("lists failed binary audits", () => {
    const ids = parsePageSpeed(mobile, "mobile").failedAudits.map((a) => a.id);
    expect(ids).toEqual(["image-alt", "link-text"]);
    expect(parsePageSpeed(mobile, "mobile").failedAudits[1].displayValue).toBe("5 links found");
  });

  it("leaves unrequested categories empty", () => {
    const result = parsePageSpeed(desktop, "desktop");
    expect(result.strategy).toBe("desktop");
    expect(result.scores).toEqual({ performance: 70, accessibility: null, bestPractices: null, seo: null });
    expect(result.metrics.lcpMs).toBe(3483);
  });

  it("throws on a Lighthouse runtime error", () => {
    const body = {
      lighthouseResult: {
        runtimeError: { code: "FAILED_DOCUMENT_REQUEST", message: "Lighthouse was unable to load the page." },
        categories: {},
        audits: {},
      },
    };
    expect(() => parsePageSpeed(body, "mobile")).toThrow(PageSpeedError);
  });

  it("throws on an unexpected body", () => {
    expect(() => parsePageSpeed({ error: { code: 500 } }, "mobile")).toThrow("unexpected response");
  });
});
