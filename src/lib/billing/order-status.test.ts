import { describe, expect, it } from "vitest";
import { orderStatusAfterRefund } from "./order-status";

describe("orderStatusAfterRefund", () => {
  it("stays paid without a refund", () => {
    expect(orderStatusAfterRefund(2900, 0)).toBe("paid");
  });

  it("is partially refunded below the full amount", () => {
    expect(orderStatusAfterRefund(2900, 1000)).toBe("partially_refunded");
  });

  it("is refunded at or above the full amount", () => {
    expect(orderStatusAfterRefund(2900, 2900)).toBe("refunded");
    expect(orderStatusAfterRefund(2900, 3100)).toBe("refunded");
  });
});
