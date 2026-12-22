import { describe, expect, it } from "vitest";
import { canInvite, inviteExpiry, inviteState, seatLimit } from "@/lib/invites";

const now = new Date("2026-12-22T12:00:00Z");
const tomorrow = new Date("2026-12-23T12:00:00Z");
const yesterday = new Date("2026-12-21T12:00:00Z");
const pending = { status: "invited" as const, email: "Sam@Studio.com", inviteExpiresAt: tomorrow };

describe("inviteState", () => {
  it("is valid for the invited email, ignoring case and spaces", () => {
    expect(inviteState(pending, " sam@studio.com ", now)).toBe("valid");
  });

  it("is expired after the expiry time", () => {
    expect(inviteState({ ...pending, inviteExpiresAt: yesterday }, "sam@studio.com", now)).toBe(
      "expired",
    );
  });

  it("treats a missing expiry as expired", () => {
    expect(inviteState({ ...pending, inviteExpiresAt: null }, "sam@studio.com", now)).toBe("expired");
  });

  it("is used once accepted", () => {
    expect(inviteState({ ...pending, status: "active" }, "sam@studio.com", now)).toBe("used");
  });

  it("rejects a different email", () => {
    expect(inviteState(pending, "someone@else.com", now)).toBe("wrong_email");
  });
});

describe("seatLimit", () => {
  it("gives the trial one seat", () => expect(seatLimit(null)).toBe(1));
  it("gives Agency three seats", () => expect(seatLimit("agency")).toBe(3));
  it("falls back to one seat for an unknown plan", () => expect(seatLimit("legacy")).toBe(1));
});

describe("canInvite", () => {
  it("allows inviting while seats remain", () => expect(canInvite(3, 1, 1)).toBe(true));
  it("counts pending invites against the limit", () => expect(canInvite(3, 1, 2)).toBe(false));
  it("blocks single-seat plans", () => expect(canInvite(1, 1, 0)).toBe(false));
});

describe("inviteExpiry", () => {
  it("expires seven days out", () => {
    expect(inviteExpiry(now).toISOString()).toBe("2026-12-29T12:00:00.000Z");
  });
});
