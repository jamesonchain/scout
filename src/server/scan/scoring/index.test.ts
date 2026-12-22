import { describe, expect, it } from "vitest";
import desktopFixture from "../__fixtures__/psi-desktop.json";
import mobileFixture from "../__fixtures__/psi-mobile.json";
import scrape from "../__fixtures__/scrape-desktop.json";
import { extractHtmlSignals } from "../html/signals";
import { parsePageSpeed } from "../pagespeed/parse";
import { ScoringError, scoreScan, sortIssues } from "./index";
import { fastPageSpeed, healthyInput, healthySignals } from "./test-helpers";

describe("scoreScan", () => {
  it("gives a healthy site a low Opportunity Score", () => {
    const result = scoreScan(healthyInput());
    expect(result.opportunityScore).toBeLessThan(15);
    expect(result.qualityScore).toBeGreaterThan(95);
    expect(result.issues).toEqual([]);
    expect(Object.keys(result.categoryScores)).toHaveLength(9);
  });

  it("gives a neglected site a high Opportunity Score", () => {
    const result = scoreScan(
      healthyInput({
        html: healthySignals({
          viewport: { present: false, content: null, blocksZoom: false },
          layoutTables: 2,
          copyrightYear: 2012,
          jquery: { present: true, version: "1.4.2" },
          forms: { total: 0, contactForms: 0 },
          emailLinks: [],
          phoneLinks: [],
          booking: { providers: [], hasBookingLink: false },
          reviews: { widgets: [], hasTestimonials: false },
          hasAggregateRating: false,
          socials: [],
          metaDescription: null,
          images: { total: 12, missingAlt: 12 },
        }),
        mobile: fastPageSpeed("mobile", { scores: { performance: 18, seo: 60, accessibility: 55 }, metrics: { lcpMs: 9000 } }),
        desktop: fastPageSpeed("desktop", { scores: { performance: 45 } }),
        security: { https: false, redirectsToHttps: false, finalUrl: "http://a.com/", error: "ECONNREFUSED" },
        links: { checked: 10, broken: [{ url: "https://a.com/x", status: 404 }, { url: "https://a.com/y", status: 404 }, { url: "https://a.com/z", status: 500 }] },
      }),
    );
    expect(result.opportunityScore).toBeGreaterThanOrEqual(70);
    expect(result.issues[0].severity).toBe("critical");
  });

  it("rescales weights when categories have no data", () => {
    const result = scoreScan(healthyInput({ mobile: null, desktop: null, links: null, security: null }));
    expect(result.categoryScores.speed).toBeUndefined();
    expect(result.categoryScores.security).toBeUndefined();
    expect(result.opportunityScore).toBe(0);
  });

  it("scores PageSpeed data alone", () => {
    const result = scoreScan(
      healthyInput({ html: null, security: null, links: null, mobile: fastPageSpeed("mobile", { scores: { performance: 40 } }), desktop: null }),
    );
    expect(Object.keys(result.categoryScores).sort()).toEqual(["accessibility", "mobile", "seo", "speed"]);
  });

  it("refuses to score without any data", () => {
    expect(() => scoreScan(healthyInput({ html: null, mobile: null, desktop: null, security: null, links: null }))).toThrow(
      ScoringError,
    );
  });

  it("is deterministic", () => {
    const input = healthyInput({ html: healthySignals({ copyrightYear: 2019, phoneLinks: [] }) });
    expect(scoreScan(input)).toEqual(scoreScan(input));
  });

  it("scores the recorded roofing site", () => {
    const now = new Date("2026-12-22T00:00:00Z");
    const result = scoreScan({
      url: scrape.url,
      html: extractHtmlSignals(scrape.html.data, scrape.url, now),
      mobile: parsePageSpeed(mobileFixture, "mobile"),
      desktop: parsePageSpeed(desktopFixture, "desktop"),
      security: { https: true, redirectsToHttps: true, finalUrl: scrape.url, error: null },
      links: { checked: 20, broken: [] },
      now,
    });
    expect(result.categoryScores.speed).toBe(62);
    expect(result.issues.map((i) => i.code)).toEqual(
      expect.arrayContaining(["slow_main_content", "slow_first_paint", "outdated_jquery", "heavy_page"]),
    );
    // A tidy site that is very slow on phones: worth a pitch, not a top lead.
    expect(result.opportunityScore).toBeGreaterThanOrEqual(20);
    expect(result.opportunityScore).toBeLessThan(40);
  });
});

describe("sortIssues", () => {
  it("orders by severity, then category weight", () => {
    const base = { title: "", description: "", fix: "" };
    const sorted = sortIssues([
      { ...base, code: "a", category: "links", severity: "high" },
      { ...base, code: "b", category: "trust", severity: "low" },
      { ...base, code: "c", category: "speed", severity: "high" },
      { ...base, code: "d", category: "security", severity: "critical" },
    ]);
    expect(sorted.map((i) => i.code)).toEqual(["d", "c", "a", "b"]);
  });
});
