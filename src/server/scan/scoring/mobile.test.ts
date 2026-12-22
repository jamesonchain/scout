import { describe, expect, it } from "vitest";
import { scoreMobile } from "./mobile";
import { failed, fastPageSpeed, healthyInput, healthySignals } from "./test-helpers";

describe("scoreMobile", () => {
  it("scores a responsive site 100", () => {
    expect(scoreMobile(healthyInput())).toEqual({ score: 100, issues: [] });
  });

  it("has no score without HTML or a mobile run", () => {
    expect(scoreMobile(healthyInput({ html: null, mobile: null })).score).toBeNull();
  });

  it("flags a missing viewport as critical", () => {
    const result = scoreMobile(
      healthyInput({ html: healthySignals({ viewport: { present: false, content: null, blocksZoom: false } }) }),
    );
    expect(result.issues).toMatchObject([{ code: "no_viewport_meta", severity: "critical" }]);
    expect(result.score).toBe(50);
  });

  it("flags a fixed-width viewport", () => {
    const result = scoreMobile(
      healthyInput({ html: healthySignals({ viewport: { present: true, content: "width=1024", blocksZoom: false } }) }),
    );
    expect(result.issues).toMatchObject([{ code: "fixed_width_layout", severity: "high" }]);
    expect(result.issues[0].description).toContain("1024 pixels");
  });

  it("uses Lighthouse tap target and font size audits", () => {
    const result = scoreMobile(
      healthyInput({
        mobile: fastPageSpeed("mobile", { failedAudits: [failed("target-size"), failed("font-size", "62% legible")] }),
      }),
    );
    expect(result.issues.map((i) => i.code)).toEqual(["small_tap_targets", "small_text"]);
    expect(result.score).toBe(70);
  });

  it("still scores from Lighthouse when the HTML is missing", () => {
    const result = scoreMobile(healthyInput({ html: null, mobile: fastPageSpeed("mobile", { failedAudits: [failed("target-size")] }) }));
    expect(result.score).toBe(85);
  });
});
