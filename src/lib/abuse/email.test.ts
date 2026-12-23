import { describe, expect, it } from "vitest";
import { emailDomain, isDisposableEmail, normalizeEmail } from "./email";

describe("emailDomain", () => {
  it("returns the lowercase domain", () => {
    expect(emailDomain("Jane@Studio.CO")).toBe("studio.co");
    expect(emailDomain("no-at-sign")).toBe("");
  });
});

describe("isDisposableEmail", () => {
  it("catches throwaway inboxes and their subdomains", () => {
    expect(isDisposableEmail("x@mailinator.com")).toBe(true);
    expect(isDisposableEmail("x@MAILINATOR.com")).toBe(true);
    expect(isDisposableEmail("x@eu.yopmail.com")).toBe(true);
  });

  it("lets real addresses through", () => {
    expect(isDisposableEmail("jane@gmail.com")).toBe(false);
    expect(isDisposableEmail("jane@studio.co")).toBe(false);
    expect(isDisposableEmail("jane@notmailinator.com")).toBe(false);
  });
});

describe("normalizeEmail", () => {
  it("drops +tags and case", () => {
    expect(normalizeEmail(" Jane+scout@Studio.co ")).toBe("jane@studio.co");
  });

  it("ignores dots for Gmail and folds googlemail into gmail", () => {
    expect(normalizeEmail("j.a.n.e+1@gmail.com")).toBe("jane@gmail.com");
    expect(normalizeEmail("jane@googlemail.com")).toBe("jane@gmail.com");
  });

  it("keeps dots for other providers", () => {
    expect(normalizeEmail("j.ane@studio.co")).toBe("j.ane@studio.co");
  });
});
