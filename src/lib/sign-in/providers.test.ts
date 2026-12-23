import { describe, expect, it } from "vitest";
import { enabledProviders, isSocialProvider } from "./providers";

describe("enabledProviders", () => {
  it("always has Google, and nothing else without keys", () => {
    expect(enabledProviders({})).toEqual({ google: true, github: false, apple: false });
  });

  it("turns GitHub on only when both keys are set", () => {
    expect(enabledProviders({ GITHUB_CLIENT_ID: "id" }).github).toBe(false);
    expect(enabledProviders({ GITHUB_CLIENT_ID: "id", GITHUB_CLIENT_SECRET: "secret" }).github).toBe(true);
  });

  it("keeps Apple off until the flag is on and both keys are set", () => {
    const keys = { APPLE_CLIENT_ID: "id", APPLE_CLIENT_SECRET: "secret" };
    expect(enabledProviders(keys).apple).toBe(false);
    expect(enabledProviders({ ...keys, AUTH_APPLE_ENABLED: "false" }).apple).toBe(false);
    expect(enabledProviders({ AUTH_APPLE_ENABLED: "true" }).apple).toBe(false);
    expect(enabledProviders({ ...keys, AUTH_APPLE_ENABLED: "true" }).apple).toBe(true);
  });
});

describe("isSocialProvider", () => {
  it("accepts known providers only", () => {
    expect(isSocialProvider("github")).toBe(true);
    expect(isSocialProvider("credential")).toBe(false);
  });
});
