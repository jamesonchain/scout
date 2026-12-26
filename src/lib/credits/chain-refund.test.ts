import { describe, expect, it } from "vitest";
import { chainRefundKey, chainRefundMessage, planChainRefunds } from "./chain-refund";

describe("planChainRefunds", () => {
  it("groups the chain leads still owed a credit by workspace", () => {
    const plan = planChainRefunds([
      { leadId: "l1", workspaceId: "w1", chain: "KFC", alreadyRefunded: false },
      { leadId: "l2", workspaceId: "w1", chain: "Shoprite", alreadyRefunded: false },
      { leadId: "l3", workspaceId: "w2", chain: "GTBank", alreadyRefunded: false },
      { leadId: "l4", workspaceId: "w2", chain: null, alreadyRefunded: false },
      { leadId: "l5", workspaceId: "w3", chain: "KFC", alreadyRefunded: true },
    ]);
    expect(Object.fromEntries(plan)).toEqual({ w1: ["l1", "l2"], w2: ["l3"] });
  });

  it("refunds a lead once even when the ledger lists it twice", () => {
    const row = { leadId: "l1", workspaceId: "w1", chain: "KFC", alreadyRefunded: false };
    expect(planChainRefunds([row, row]).get("w1")).toEqual(["l1"]);
  });

  it("plans nothing when every chain lead was refunded already", () => {
    expect(planChainRefunds([{ leadId: "l1", workspaceId: "w1", chain: "KFC", alreadyRefunded: true }]).size).toBe(0);
  });
});

describe("chain refund wording", () => {
  it("says how many credits came back", () => {
    expect(chainRefundMessage(3)).toBe("We refunded 3 credits for big chain leads. Scout now hides chains by default.");
    expect(chainRefundMessage(1)).toBe("We refunded 1 credit for big chain leads. Scout now hides chains by default.");
  });

  it("keys each refund by its lead", () => {
    expect(chainRefundKey("lead_1")).toBe("chain:lead_1");
  });
});
