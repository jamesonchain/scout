import { describe, expect, it } from "vitest";
import {
  creditsLowMessage,
  nextStepDueMessage,
  paymentReceivedMessage,
  proposalAcceptedMessage,
  replyLoggedMessage,
  reportOpenedMessage,
  scanFinishedMessage,
} from "./messages";

describe("scanFinishedMessage", () => {
  it("names the business, score and issue count and links the lead", () => {
    expect(
      scanFinishedMessage({ scanId: "scan_1", leadId: "lead_1", businessName: "Toothbar", opportunityScore: 72, issues: 9 }),
    ).toEqual({
      title: "Scan finished: Toothbar",
      body: "Opportunity score 72 with 9 issues found.",
      href: "/leads/lead_1",
      dedupeKey: "scan-finished:scan_1:lead_1",
      pushTag: "scan_finished",
    });
  });

  it("handles one issue and a missing score", () => {
    expect(
      scanFinishedMessage({ scanId: "s", leadId: "l", businessName: "B", opportunityScore: null, issues: 1 }).body,
    ).toBe("Scored with 1 issue found.");
  });
});

describe("reportOpenedMessage", () => {
  it("is keyed to the report so it fires once", () => {
    const message = reportOpenedMessage({ reportId: "rep_1", leadId: "lead_1", businessName: "Toothbar" });
    expect(message.title).toBe("Toothbar opened your report");
    expect(message.href).toBe("/leads/lead_1");
    expect(message.dedupeKey).toBe("report-opened:rep_1");
  });
});

describe("replyLoggedMessage", () => {
  it("names who logged the reply", () => {
    expect(replyLoggedMessage({ leadId: "lead_1", businessName: "Toothbar", actorName: "Ana" })).toEqual({
      title: "Toothbar replied",
      body: "Ana moved the deal to Replied.",
      href: "/leads/lead_1",
    });
  });

  it("falls back when the teammate has no name", () => {
    expect(replyLoggedMessage({ leadId: "l", businessName: "B", actorName: null }).body).toBe(
      "A teammate moved the deal to Replied.",
    );
  });
});

describe("proposalAcceptedMessage", () => {
  it("names the signer and total and links the proposal", () => {
    const message = proposalAcceptedMessage({
      proposalId: "prop_1",
      businessName: "Toothbar",
      total: "$2,400.00",
      signerName: "Dana Lee",
    });
    expect(message.title).toBe("Toothbar accepted your proposal");
    expect(message.body).toBe("Dana Lee accepted $2,400.00. The deal is marked Won.");
    expect(message.href).toBe("/proposals/prop_1");
    expect(message.dedupeKey).toBe("proposal-accepted:prop_1");
  });
});

describe("paymentReceivedMessage", () => {
  it("says how many credits were added and links billing", () => {
    const message = paymentReceivedMessage({ orderId: "ord_1", productName: "Starter", amount: "$29.00", credits: 100 });
    expect(message.title).toBe("Payment received: Starter");
    expect(message.body).toBe("$29.00 paid. 100 lead credits added to your workspace.");
    expect(message.href).toBe("/settings/billing");
    expect(message.dedupeKey).toBe("payment-received:ord_1");
  });

  it("leaves out credits when none were granted", () => {
    expect(paymentReceivedMessage({ orderId: "o", productName: "Pro", amount: "$49.00", credits: 0 }).body).toBe(
      "$49.00 paid.",
    );
  });
});

describe("creditsLowMessage", () => {
  it("counts the credits left and dedupes per workspace per day", () => {
    const message = creditsLowMessage({ workspaceId: "ws_1", balance: 1, day: "2026-12-23" });
    expect(message.title).toBe("1 lead credit left");
    expect(message.dedupeKey).toBe("credits-low:ws_1:2026-12-23");
    expect(message.href).toBe("/settings/billing");
  });

  it("says when credits ran out", () => {
    expect(creditsLowMessage({ workspaceId: "w", balance: 0, day: "d" }).title).toBe("You're out of lead credits");
  });
});

describe("nextStepDueMessage", () => {
  it("names the deal and its step when only one is due", () => {
    const message = nextStepDueMessage({
      userId: "u_1",
      period: "2026-12-23T09",
      deals: [{ businessName: "Toothbar", nextStep: "Send the proposal" }],
    });
    expect(message).toEqual({
      title: "Next step due: Toothbar",
      body: "Send the proposal",
      href: "/pipeline",
      dedupeKey: "next-step-due:u_1:2026-12-23T09",
    });
  });

  it("lists up to three businesses in a digest", () => {
    const deals = ["A", "B", "C", "D", "E"].map((businessName) => ({ businessName, nextStep: null }));
    const message = nextStepDueMessage({ userId: "u", period: "p", deals });
    expect(message.title).toBe("5 next steps due");
    expect(message.body).toBe("A, B, C and 2 more.");
  });
});
