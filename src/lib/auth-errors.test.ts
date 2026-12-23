import { describe, expect, it } from "vitest";
import { authErrorMessage, unlinkErrorMessage } from "@/lib/auth-errors";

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

  it("explains how to connect a method an existing account has not linked", () => {
    expect(authErrorMessage("account_not_linked")).toMatch(/connect this one in Settings/);
  });

  it("asks for a verified primary email when the provider has none", () => {
    expect(authErrorMessage("email_not_found")).toMatch(/verified email/);
    expect(authErrorMessage("email_not_verified")).toMatch(/verified email/);
  });

  it("explains a provider account that belongs to someone else", () => {
    expect(authErrorMessage("account_already_linked_to_different_user")).toMatch(/different Scout account/);
  });

  it("explains a profile the provider would not share", () => {
    expect(authErrorMessage("unable_to_get_user_info")).toMatch(/read your profile/);
  });

  it("explains a provider account that could not be connected", () => {
    expect(authErrorMessage("unable_to_link_account")).toMatch(/couldn't connect/);
  });

  it("falls back to a generic message", () => {
    expect(authErrorMessage("SOMETHING_NEW")).toBe("We couldn't sign you in. Please try again.");
  });
});

describe("unlinkErrorMessage", () => {
  it("explains why the last method stays", () => {
    expect(unlinkErrorMessage("LAST_SIGN_IN_METHOD")).toMatch(/at least one way to sign in/);
  });

  it("asks for a fresh sign in when the session is old", () => {
    expect(unlinkErrorMessage("SESSION_NOT_FRESH")).toMatch(/sign out and back in/);
  });

  it("falls back to a generic message", () => {
    expect(unlinkErrorMessage(undefined)).toBe("We couldn't disconnect that method. Please try again.");
  });
});
