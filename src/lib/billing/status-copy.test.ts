import { describe, expect, it } from "vitest";
import { orderStatusLabel, subscriptionLine } from "./status-copy";

const renewsAt = new Date("2027-01-22T12:00:00Z");

describe("subscriptionLine", () => {
  it("shows the renewal date while active", () => {
    expect(subscriptionLine({ status: "active", cancelAtPeriodEnd: false, renewsAt })).toEqual({
      text: "Renews on January 22, 2027.",
      tone: "neutral",
    });
  });

  it("warns when the subscription will not renew", () => {
    expect(subscriptionLine({ status: "active", cancelAtPeriodEnd: true, renewsAt })).toEqual({
      text: "Ends on January 22, 2027. It will not renew.",
      tone: "warning",
    });
  });

  it("flags a failed payment", () => {
    expect(subscriptionLine({ status: "past_due", cancelAtPeriodEnd: false, renewsAt })?.tone).toBe("danger");
  });

  it("says when it ended", () => {
    expect(subscriptionLine({ status: "canceled", cancelAtPeriodEnd: false, renewsAt })?.text).toBe(
      "Ended on January 22, 2027.",
    );
  });

  it("has nothing to say without a subscription", () => {
    expect(subscriptionLine({ status: null, cancelAtPeriodEnd: false, renewsAt: null })).toBeNull();
  });
});

describe("orderStatusLabel", () => {
  const order = { status: "paid", chargebackCents: 0, disputeStatus: null };

  it("labels paid and refunded orders", () => {
    expect(orderStatusLabel(order)).toEqual({ label: "Paid", tone: "success" });
    expect(orderStatusLabel({ ...order, status: "partially_refunded" }).label).toBe("Partly refunded");
    expect(orderStatusLabel({ ...order, status: "refunded" }).label).toBe("Refunded");
  });

  it("puts chargebacks and open disputes first", () => {
    expect(orderStatusLabel({ ...order, chargebackCents: 2900 }).label).toBe("Charged back");
    expect(orderStatusLabel({ ...order, disputeStatus: "needs_response" }).label).toBe("Disputed");
    expect(orderStatusLabel({ ...order, disputeStatus: "won" }).label).toBe("Paid");
  });
});
