import { describe, expect, it } from "vitest";
import { dropBlockedMeasurements, linksLookBlocked, pageSpeedSawErrorPage, securityLooksBlocked } from "./blocked";
import type { LinkCheckResult, PageSpeedResult, SecurityResult } from "./types";

function pageSpeed(failed: string[] = []): PageSpeedResult {
  return {
    strategy: "mobile",
    finalUrl: "https://example.com/",
    lighthouseVersion: "12",
    scores: { performance: 100, accessibility: 90, bestPractices: 90, seo: 60 },
    metrics: { fcpMs: 500, lcpMs: 600, tbtMs: 0, cls: 0, speedIndexMs: 600, ttfbMs: 100, totalBytes: 2000 },
    failedAudits: failed.map((id) => ({ id, title: id, displayValue: null })),
  };
}

const links = (checked: number, broken: number): LinkCheckResult => ({
  checked,
  broken: Array.from({ length: broken }, (_, i) => ({ url: `https://example.com/${i}`, status: null })),
});

const security = (https: boolean): SecurityResult => ({ https, redirectsToHttps: null, finalUrl: null, error: https ? null : "ECONNRESET" });

describe("pageSpeedSawErrorPage", () => {
  it("is true when Lighthouse got an error status", () => {
    expect(pageSpeedSawErrorPage(pageSpeed(["http-status-code", "is-crawlable"]))).toBe(true);
    expect(pageSpeedSawErrorPage(pageSpeed(["is-crawlable"]))).toBe(false);
    expect(pageSpeedSawErrorPage(null)).toBe(false);
  });
});

describe("linksLookBlocked", () => {
  it("needs every link to fail, and enough links", () => {
    expect(linksLookBlocked(links(20, 20))).toBe(true);
    expect(linksLookBlocked(links(20, 19))).toBe(false);
    expect(linksLookBlocked(links(2, 2))).toBe(false);
    expect(linksLookBlocked(null)).toBe(false);
  });
});

describe("securityLooksBlocked", () => {
  it("only blames the check when a browser loaded the page over https", () => {
    expect(securityLooksBlocked(security(false), "https://example.com/")).toBe(true);
    expect(securityLooksBlocked(security(false), "http://example.com/")).toBe(false);
    expect(securityLooksBlocked(security(true), "https://example.com/")).toBe(false);
  });
});

describe("dropBlockedMeasurements", () => {
  const blocked = {
    mobile: pageSpeed(["http-status-code", "is-crawlable"]),
    desktop: pageSpeed(["http-status-code"]),
    security: security(false),
    links: links(20, 20),
  };

  it("drops results that measured a bot wall when the page rendered", () => {
    const out = dropBlockedMeasurements({ ...blocked, renderedUrl: "https://example.com/" });
    expect(out).toMatchObject({ mobile: null, desktop: null, security: null, links: null });
    expect(out.warnings).toHaveLength(4);
  });

  it("keeps everything when no page rendered", () => {
    const out = dropBlockedMeasurements({ ...blocked, renderedUrl: null });
    expect(out.mobile).toBe(blocked.mobile);
    expect(out.links).toBe(blocked.links);
    expect(out.warnings).toEqual([]);
  });

  it("keeps healthy results", () => {
    const healthy = { mobile: pageSpeed(), desktop: pageSpeed(), security: security(true), links: links(20, 1) };
    const out = dropBlockedMeasurements({ ...healthy, renderedUrl: "https://example.com/" });
    expect(out).toMatchObject(healthy);
    expect(out.warnings).toEqual([]);
  });
});
