import { describe, expect, it } from "vitest";
import { authErrorMessage } from "@/lib/auth-errors";

describe("authErrorMessage", () => {
  it("returns null without an error", () => {
    expect(authErrorMessage(null)).toBeNull();
    expect(authErrorMessage("")).toBeNull();
  });

  it("explains expired magic links", () => {
    expect(authErrorMessage("EXPIRED_TOKEN")).toMatch(/expired/);
    expect(authErrorMessage("invalid_token")).toMatch(/expired/);
  });

  it("explains a cancelled provider sign in, whichever provider", () => {
    expect(authErrorMessage("access_denied")).toMatch(/cancelled/);
  });

  it("falls back to a generic message", () => {
    expect(authErrorMessage("SOMETHING_NEW")).toBe("We couldn't sign you in. Please try again.");
  });
});
