import { describe, expect, it } from "vitest";
import { reportOpenedEmail } from "./report-opened";

describe("reportOpenedEmail", () => {
  const email = reportOpenedEmail({
    businessName: "Riley's Roofing & Co",
    leadUrl: "https://scout.test/leads/lead_1",
    reportUrl: "https://scout.test/r/rileys-roofing-abc",
  });

  it("names the business in the subject", () => {
    expect(email.subject).toBe("Riley's Roofing & Co just opened your audit report");
  });

  it("escapes the business name in HTML", () => {
    expect(email.html).toContain("Riley&#39;s Roofing &amp; Co");
  });

  it("links the lead and the report in both versions", () => {
    for (const body of [email.html, email.text]) {
      expect(body).toContain("https://scout.test/leads/lead_1");
      expect(body).toContain("https://scout.test/r/rileys-roofing-abc");
    }
  });
});
