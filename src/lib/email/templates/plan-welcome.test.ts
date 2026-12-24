import { describe, expect, it } from "vitest";
import { planWelcome } from "@/content/plan-welcome";
import { planWelcomeEmail } from "./plan-welcome";

const input = {
  firstName: "James",
  workspaceName: "James' <Studio>",
  amount: "$49.00",
  credits: 400,
  balance: 1404,
  stepUrls: ["https://scout.test/searches/new", "https://scout.test/settings/branding"] as [string, string],
  billingUrl: "https://scout.test/settings/billing",
};

describe("planWelcomeEmail", () => {
  const email = planWelcomeEmail({ ...input, welcome: planWelcome("pro_monthly") });

  it("welcomes the buyer to their plan in the subject", () => {
    expect(email.subject).toBe("Welcome to Scout Pro: you're all set");
  });

  it("says what was paid, what arrived and the new balance, in both versions", () => {
    for (const body of [email.html, email.text]) {
      expect(body).toContain("$49.00");
      expect(body).toContain("400 lead credits");
      expect(body).toContain("1,404 to use");
      expect(body).toContain("White label reports");
      expect(body).toContain("https://scout.test/searches/new");
      expect(body).toContain("https://scout.test/settings/branding");
      expect(body).toContain("https://scout.test/settings/billing");
    }
  });

  it("escapes text in HTML", () => {
    expect(email.html).toContain("James&#39; &lt;Studio&gt;");
    expect(email.html).not.toContain("<Studio>");
  });

  it("names a top up by what it added", () => {
    const topup = planWelcomeEmail({ ...input, credits: 100, welcome: planWelcome("topup") });
    expect(topup.subject).toBe("100 more leads are ready");
  });

  it("greets without a name when there is none", () => {
    expect(planWelcomeEmail({ ...input, firstName: null, welcome: planWelcome("starter") }).text).toContain("\nHi,\n");
  });
});
