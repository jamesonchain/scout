import { describe, expect, it } from "vitest";
import { scoreAccessibility } from "./accessibility";
import { failed, fastPageSpeed, healthyInput, healthySignals } from "./test-helpers";

const withImages = (total: number, missingAlt: number) =>
  scoreAccessibility(healthyInput({ html: healthySignals({ images: { total, missingAlt } }) })).issues[0];

describe("scoreAccessibility", () => {
  it("blends Lighthouse with the rule score for a clean site", () => {
    expect(scoreAccessibility(healthyInput())).toEqual({ score: 98, issues: [] });
  });

  it("has no score without HTML or Lighthouse accessibility", () => {
    expect(scoreAccessibility(healthyInput({ html: null, mobile: null })).score).toBeNull();
  });

  it("scales missing alt text severity with how many images lack it", () => {
    expect(withImages(10, 1)).toMatchObject({ severity: "low", evidence: { missingAlt: 1, total: 10 } });
    expect(withImages(20, 4)).toMatchObject({ severity: "medium" });
    expect(withImages(6, 5)).toMatchObject({ severity: "high" });
    expect(withImages(10, 0)).toBeUndefined();
  });

  it("falls back to the Lighthouse alt audit without HTML", () => {
    const result = scoreAccessibility(
      healthyInput({ html: null, mobile: fastPageSpeed("mobile", { failedAudits: [failed("image-alt")] }) }),
    );
    expect(result.issues).toMatchObject([{ code: "missing_alt_text", severity: "medium" }]);
    expect(result.score).toBe(96);
  });

  it("reports failed Lighthouse audits", () => {
    const result = scoreAccessibility(
      healthyInput({
        mobile: fastPageSpeed("mobile", { failedAudits: [failed("color-contrast"), failed("label"), failed("button-name")] }),
      }),
    );
    expect(result.issues.map((i) => i.code)).toEqual(["low_contrast", "unlabeled_fields", "unnamed_buttons"]);
  });

  it("flags blocked zoom and a missing language", () => {
    const result = scoreAccessibility(
      healthyInput({
        html: healthySignals({ lang: null, viewport: { present: true, content: "width=device-width, user-scalable=no", blocksZoom: true } }),
      }),
    );
    expect(result.issues.map((i) => i.code)).toEqual(["zoom_disabled", "missing_lang"]);
  });
});
