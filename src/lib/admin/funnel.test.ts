import { describe, expect, it } from "vitest";
import { funnelSteps } from "./funnel";

const counts = { signedUp: 40, onboarded: 30, searched: 20, unlockedLead: 10, createdReport: 8, reportViewed: 4, paid: 2 };

describe("funnelSteps", () => {
  it("runs from sign up to paid", () => {
    expect(funnelSteps(counts).map((s) => s.key)).toEqual([
      "signedUp",
      "onboarded",
      "searched",
      "unlockedLead",
      "createdReport",
      "reportViewed",
      "paid",
    ]);
  });

  it("gives rates from sign up and from the previous step", () => {
    const paid = funnelSteps(counts).at(-1)!;
    expect(paid.ofSignups).toBe(0.05);
    expect(paid.ofPrevious).toBe(0.5);
    expect(funnelSteps(counts)[0]!.ofPrevious).toBe(1);
  });

  it("never divides by zero", () => {
    const empty = funnelSteps({ signedUp: 0, onboarded: 0, searched: 0, unlockedLead: 0, createdReport: 0, reportViewed: 0, paid: 0 });
    expect(empty.every((s) => s.ofSignups === 0 && s.ofPrevious === 0)).toBe(true);
  });
});
