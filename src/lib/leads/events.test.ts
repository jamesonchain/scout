import { describe, expect, it } from "vitest";
import { describeLeadEvent } from "./events";

describe("describeLeadEvent", () => {
  it("describes scans with their score", () => {
    expect(describeLeadEvent("scanned", { opportunityScore: 72 })).toBe("Website scanned: Opportunity Score 72");
    expect(describeLeadEvent("scanned", { opportunityScore: 40, cached: true })).toBe(
      "Website scanned: Opportunity Score 40 (recent scan reused)",
    );
    expect(describeLeadEvent("scanned", null)).toBe("Website scanned");
  });

  it("describes stage changes", () => {
    expect(describeLeadEvent("stage_changed", { to: "Meeting" })).toBe("Moved to Meeting");
    expect(describeLeadEvent("stage_changed", {})).toBe("Pipeline stage changed");
  });

  it("says when a lead cost nothing because no one can reach it", () => {
    expect(describeLeadEvent("unlocked", { free: true })).toMatch(/no cost/);
    expect(describeLeadEvent("unlocked", null)).toBe("Unlocked for 1 credit");
    expect(describeLeadEvent("unlocked", { free: true, reason: "chain" })).toBe("Unlocked at no cost: a chain or franchise branch");
    expect(describeLeadEvent("credit_refunded", null)).toMatch(/refunded/);
  });

  it("has a line for every event type", () => {
    for (const type of ["created", "unlocked", "note_added", "report_viewed", "deal_won"] as const) {
      expect(describeLeadEvent(type, null).length).toBeGreaterThan(5);
    }
  });
});
