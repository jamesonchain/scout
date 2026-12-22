import { describe, expect, it } from "vitest";
import { scoreSeo } from "./seo";
import { failed, fastPageSpeed, healthyInput, healthySignals } from "./test-helpers";

const withHtml = (overrides: Parameters<typeof healthySignals>[0]) =>
  scoreSeo(healthyInput({ html: healthySignals(overrides) }));

describe("scoreSeo", () => {
  it("scores a well optimised site 100", () => {
    expect(scoreSeo(healthyInput())).toEqual({ score: 100, issues: [] });
  });

  it("has no score without HTML or a Lighthouse SEO score", () => {
    expect(scoreSeo(healthyInput({ html: null, mobile: null, desktop: null })).score).toBeNull();
  });

  it("uses the Lighthouse score alone when HTML is missing", () => {
    expect(scoreSeo(healthyInput({ html: null, mobile: fastPageSpeed("mobile", { scores: { seo: 70 } }) })).score).toBe(70);
  });

  it("blends Lighthouse with the rule score", () => {
    const result = scoreSeo(
      healthyInput({ html: healthySignals({ metaDescription: null }), mobile: fastPageSpeed("mobile", { scores: { seo: 75 } }) }),
    );
    expect(result.score).toBe(80);
  });

  it("flags noindex as critical", () => {
    expect(withHtml({ robotsNoindex: true }).issues).toMatchObject([{ code: "noindex", severity: "critical" }]);
    expect(
      scoreSeo(healthyInput({ mobile: fastPageSpeed("mobile", { failedAudits: [failed("is-crawlable")] }) })).issues[0].code,
    ).toBe("noindex");
  });

  it("checks the title", () => {
    expect(withHtml({ title: null }).issues[0]).toMatchObject({ code: "missing_title", severity: "high" });
    expect(withHtml({ title: "Home" }).issues[0]).toMatchObject({ code: "short_title", severity: "low" });
    expect(withHtml({ title: "x".repeat(70) }).issues[0]).toMatchObject({ code: "long_title", severity: "low" });
  });

  it("checks the description and headings", () => {
    expect(withHtml({ metaDescription: null }).issues[0].code).toBe("missing_meta_description");
    expect(withHtml({ h1Count: 0 }).issues[0].code).toBe("missing_h1");
    expect(withHtml({ h1Count: 3 }).issues[0]).toMatchObject({ code: "multiple_h1", evidence: { h1Count: 3 } });
  });

  it("looks for local business structured data", () => {
    expect(withHtml({ structuredDataTypes: ["WebSite", "WebPage"] }).issues[0].code).toBe("no_local_business_schema");
    expect(withHtml({ structuredDataTypes: ["RoofingContractor"] }).issues).toEqual([]);
    expect(withHtml({ structuredDataTypes: ["HomeAndConstructionBusiness"] }).issues).toEqual([]);
  });

  it("flags vague link text and error pages from Lighthouse", () => {
    const result = scoreSeo(
      healthyInput({ mobile: fastPageSpeed("mobile", { failedAudits: [failed("link-text"), failed("http-status-code")] }) }),
    );
    expect(result.issues.map((i) => i.code)).toEqual(["error_status", "vague_link_text"]);
  });
});
