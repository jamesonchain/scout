import { describe, expect, it } from "vitest";
import { getPlan, PLANS } from "@/config/plans";
import { planWelcome, type PaidPlanWelcomeId } from "./plan-welcome";

const paid = PLANS.filter((p) => p.id !== "trial").map((p) => p.id as PaidPlanWelcomeId);

describe("planWelcome", () => {
  it("welcomes every paid plan with benefits and two next steps", () => {
    for (const id of paid) {
      const welcome = planWelcome(id);
      expect(welcome.title, id).toBeTruthy();
      expect(welcome.benefits.length, id).toBeGreaterThanOrEqual(2);
      expect(welcome.steps, id).toHaveLength(2);
      expect(welcome.steps[0].href, id).toBe("/searches/new");
    }
  });

  it("quotes the plan's own credits and seats", () => {
    expect(planWelcome("starter").benefits[0]!.title).toContain(String(getPlan("starter").credits));
    expect(planWelcome("pro_monthly").benefits[0]!.title).toContain(String(getPlan("pro_monthly").credits));
    expect(planWelcome("agency").benefits[0]!.title).toContain(getPlan("agency").credits.toLocaleString("en-US"));
    expect(planWelcome("agency").benefits[1]!.title).toContain(String(getPlan("agency").seats));
  });

  it("only promises white label and proposals on plans that have them", () => {
    for (const id of paid) {
      const text = JSON.stringify(planWelcome(id));
      const { whiteLabel, proposals } = getPlan(id).features;
      if (!whiteLabel) expect(text, id).not.toMatch(/white label/i);
      if (!proposals) expect(text, id).not.toMatch(/proposals with/i);
    }
  });

  it("tells a top up buyer their plan is unchanged", () => {
    expect(planWelcome("topup").title).toBe("100 more leads are ready");
    expect(JSON.stringify(planWelcome("topup"))).toMatch(/features stay exactly as they were/);
  });
});
