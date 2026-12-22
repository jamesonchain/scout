import { describe, expect, it } from "vitest";
import { creditsToRevoke } from "./refund-credits";

const order = { creditsGranted: 100, amountCents: 2900, alreadyRevoked: 0, balance: 100 };

describe("creditsToRevoke", () => {
  it("takes back everything on a full refund", () => {
    expect(creditsToRevoke({ ...order, refundedCents: 2900 })).toBe(100);
  });

  it("takes back a share on a partial refund", () => {
    expect(creditsToRevoke({ ...order, refundedCents: 1450 })).toBe(50);
  });

  it("only takes the difference on a second refund", () => {
    expect(creditsToRevoke({ ...order, refundedCents: 2900, alreadyRevoked: 50, balance: 50 })).toBe(50);
  });

  it("never takes more than the workspace holds", () => {
    expect(creditsToRevoke({ ...order, refundedCents: 2900, balance: 30 })).toBe(30);
    expect(creditsToRevoke({ ...order, refundedCents: 2900, balance: 0 })).toBe(0);
    expect(creditsToRevoke({ ...order, refundedCents: 2900, balance: -2 })).toBe(0);
  });

  it("does nothing without a refund or granted credits", () => {
    expect(creditsToRevoke({ ...order, refundedCents: 0 })).toBe(0);
    expect(creditsToRevoke({ ...order, creditsGranted: 0, refundedCents: 2900 })).toBe(0);
  });

  it("caps over-refunds at the credits granted", () => {
    expect(creditsToRevoke({ ...order, refundedCents: 5000 })).toBe(100);
  });

  it("does nothing once everything is taken back", () => {
    expect(creditsToRevoke({ ...order, refundedCents: 2900, alreadyRevoked: 100 })).toBe(0);
  });
});
