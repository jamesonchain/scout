import { describe, expect, it } from "vitest";
import { canAcceptProposal, canEditProposal, effectiveStatus } from "./status";

const now = new Date("2026-12-22T12:00:00Z");
const past = new Date("2026-12-21T12:00:00Z");
const future = new Date("2026-12-30T12:00:00Z");

describe("effectiveStatus", () => {
  it("expires a sent proposal past its date", () => {
    expect(effectiveStatus({ status: "sent", expiresAt: past }, now)).toBe("expired");
    expect(effectiveStatus({ status: "viewed", expiresAt: past }, now)).toBe("expired");
  });

  it("keeps an open proposal open before its date", () => {
    expect(effectiveStatus({ status: "sent", expiresAt: future }, now)).toBe("sent");
  });

  it("never expires a decided proposal or a draft", () => {
    expect(effectiveStatus({ status: "accepted", expiresAt: past }, now)).toBe("accepted");
    expect(effectiveStatus({ status: "draft", expiresAt: past }, now)).toBe("draft");
  });

  it("treats the exact expiry time as expired", () => {
    expect(effectiveStatus({ status: "sent", expiresAt: now }, now)).toBe("expired");
  });
});

describe("canEditProposal", () => {
  it("allows drafts and open proposals", () => {
    for (const status of ["draft", "sent", "viewed"] as const) expect(canEditProposal(status)).toBe(true);
  });
  it("locks decided proposals", () => {
    for (const status of ["accepted", "declined", "expired"] as const) expect(canEditProposal(status)).toBe(false);
  });
});

describe("canAcceptProposal", () => {
  it("only accepts sent or opened proposals", () => {
    expect(canAcceptProposal("sent")).toBe(true);
    expect(canAcceptProposal("viewed")).toBe(true);
    expect(canAcceptProposal("draft")).toBe(false);
    expect(canAcceptProposal("expired")).toBe(false);
    expect(canAcceptProposal("accepted")).toBe(false);
  });
});
