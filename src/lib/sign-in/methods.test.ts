import { describe, expect, it } from "vitest";
import { canRemoveMethod, signInMethods } from "./methods";

describe("signInMethods", () => {
  it("starts with the email link, then each connected provider once", () => {
    expect(signInMethods(["google", "github", "github"], { emailLink: true })).toEqual(["email", "google", "github"]);
  });

  it("leaves out the email link when magic links are off", () => {
    expect(signInMethods(["github"], { emailLink: false })).toEqual(["github"]);
  });

  it("ignores providers Scout does not show", () => {
    expect(signInMethods(["credential"], { emailLink: true })).toEqual(["email"]);
  });
});

describe("canRemoveMethod", () => {
  it("lets a provider go while another method remains", () => {
    expect(canRemoveMethod(["email", "github"], "github")).toBe(true);
    expect(canRemoveMethod(["google", "github"], "github")).toBe(true);
  });

  it("never removes the last method", () => {
    expect(canRemoveMethod(["github"], "github")).toBe(false);
  });

  it("never removes the email link", () => {
    expect(canRemoveMethod(["email", "github"], "email")).toBe(false);
  });

  it("refuses a method the account does not have", () => {
    expect(canRemoveMethod(["email", "google"], "github")).toBe(false);
  });
});
