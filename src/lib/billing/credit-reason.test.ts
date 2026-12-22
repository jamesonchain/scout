import { describe, expect, it } from "vitest";
import { creditReasonForOrder } from "./credit-reason";

describe("creditReasonForOrder", () => {
  it("files top ups as top ups", () => {
    expect(creditReasonForOrder("topup", "purchase")).toBe("top_up");
  });

  it("files monthly renewals as renewals", () => {
    expect(creditReasonForOrder("pro_monthly", "subscription_cycle")).toBe("subscription_renewal");
  });

  it("files first payments as purchases", () => {
    expect(creditReasonForOrder("pro_monthly", "subscription_create")).toBe("purchase");
    expect(creditReasonForOrder("starter", "purchase")).toBe("purchase");
    expect(creditReasonForOrder("agency", null)).toBe("purchase");
  });
});
