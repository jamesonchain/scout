import { describe, expect, it } from "vitest";
import { scoreSecurity } from "./security";
import { healthyInput, healthySignals } from "./test-helpers";

describe("scoreSecurity", () => {
  it("scores a secure site 100", () => {
    expect(scoreSecurity(healthyInput())).toEqual({ score: 100, issues: [] });
  });

  it("has no score when the check did not run", () => {
    expect(scoreSecurity(healthyInput({ security: null })).score).toBeNull();
  });

  it("scores a site without HTTPS 0 with one critical issue", () => {
    const result = scoreSecurity(
      healthyInput({
        security: { https: false, redirectsToHttps: false, finalUrl: "http://a.com/", error: "CERT_HAS_EXPIRED" },
        html: healthySignals({ mixedContent: ["http://a.com/x.jpg"] }),
      }),
    );
    expect(result).toMatchObject({ score: 0, issues: [{ code: "no_https", severity: "critical", evidence: { error: "CERT_HAS_EXPIRED" } }] });
  });

  it("flags an http address that does not redirect", () => {
    const result = scoreSecurity(
      healthyInput({ security: { https: true, redirectsToHttps: false, finalUrl: "https://a.com/", error: null } }),
    );
    expect(result).toMatchObject({ score: 60, issues: [{ code: "http_not_redirected" }] });
  });

  it("does not penalise an unknown redirect", () => {
    const result = scoreSecurity(
      healthyInput({ security: { https: true, redirectsToHttps: null, finalUrl: "https://a.com/", error: null } }),
    );
    expect(result.score).toBe(100);
  });

  it("flags mixed content", () => {
    const result = scoreSecurity(
      healthyInput({ html: healthySignals({ mixedContent: ["http://a.com/1.jpg", "http://a.com/2.js"] }) }),
    );
    expect(result).toMatchObject({ score: 80, issues: [{ code: "mixed_content", severity: "medium" }] });
    expect(result.issues[0].description).toContain("2 files");
  });
});
