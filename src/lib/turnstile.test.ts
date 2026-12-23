import { describe, expect, it } from "vitest";
import { TURNSTILE_ENDPOINTS, isTurnstileTestSecret, turnstileOptions } from "./turnstile";

describe("isTurnstileTestSecret", () => {
  it("recognises Cloudflare's test secrets", () => {
    expect(isTurnstileTestSecret("1x0000000000000000000000000000000AA")).toBe(true);
    expect(isTurnstileTestSecret("2x0000000000000000000000000000000AA")).toBe(true);
    expect(isTurnstileTestSecret("3x0000000000000000000000000000000AA")).toBe(true);
  });

  it("treats anything else as real", () => {
    expect(isTurnstileTestSecret("0x4AAAAAAABBBBBBBBCCCCCCCCDDDDDDDD")).toBe(false);
  });
});

describe("turnstileOptions", () => {
  it("is off without a secret", () => {
    expect(turnstileOptions(undefined, "https://scout.test")).toBeNull();
    expect(turnstileOptions("", "https://scout.test")).toBeNull();
  });

  it("guards every sign in entry point", () => {
    expect(TURNSTILE_ENDPOINTS).toEqual(["/sign-in/magic-link", "/sign-in/social"]);
  });

  it("checks the action and hostname for real secrets", () => {
    expect(turnstileOptions("0x4AAAAAAA-real", "https://app.scout.test")).toMatchObject({
      provider: "cloudflare-turnstile",
      expectedAction: "login",
      allowedHostnames: ["app.scout.test"],
    });
  });

  it("skips the action and hostname for test secrets", () => {
    const options = turnstileOptions("1x0000000000000000000000000000000AA", "http://localhost:3000");
    expect(options?.expectedAction).toBeUndefined();
    expect(options?.allowedHostnames).toBeUndefined();
  });
});
