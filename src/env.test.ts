import { beforeAll, describe, expect, it, vi } from "vitest";

const valid = {
  DATABASE_URL: "postgres://user:pass@host.neon.tech/db",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
  GOOGLE_CLIENT_ID: "google-id",
  GOOGLE_CLIENT_SECRET: "google-secret",
  RESEND_API_KEY: "re_123",
  EMAIL_FROM: "Scout <hello@example.com>",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
};

let parseEnv: typeof import("@/env").parseEnv;

beforeAll(async () => {
  // env.ts validates process.env on import, so give it valid values first.
  for (const [key, value] of Object.entries(valid)) vi.stubEnv(key, value);
  ({ parseEnv } = await import("@/env"));
});

describe("parseEnv", () => {
  it("accepts the required variables alone", () => {
    expect(parseEnv(valid).DATABASE_URL).toBe(valid.DATABASE_URL);
  });

  it("treats blank optional variables as unset", () => {
    expect(parseEnv({ ...valid, AI_MODEL: "  " }).AI_MODEL).toBeUndefined();
  });

  it("names every missing required variable", () => {
    expect(() => parseEnv({})).toThrowError(/DATABASE_URL[\s\S]*NEXT_PUBLIC_APP_URL/);
  });

  it("reports a blank required variable as missing", () => {
    expect(() => parseEnv({ ...valid, RESEND_API_KEY: "" })).toThrowError(
      /Missing required variables:\n {2}- RESEND_API_KEY/,
    );
  });

  it("reports invalid values with the reason", () => {
    expect(() => parseEnv({ ...valid, BETTER_AUTH_SECRET: "short" })).toThrowError(
      /BETTER_AUTH_SECRET: must be at least 32 characters/,
    );
  });

  it("leaves GitHub sign in unset when its keys are blank", () => {
    const env = parseEnv({ ...valid, GITHUB_CLIENT_ID: "", GITHUB_CLIENT_SECRET: " " });
    expect(env.GITHUB_CLIENT_ID).toBeUndefined();
    expect(env.GITHUB_CLIENT_SECRET).toBeUndefined();
  });

  it("accepts the Apple sign in flag only as true or false", () => {
    expect(parseEnv({ ...valid, AUTH_APPLE_ENABLED: "false" }).AUTH_APPLE_ENABLED).toBe("false");
    expect(() => parseEnv({ ...valid, AUTH_APPLE_ENABLED: "yes" })).toThrowError(/AUTH_APPLE_ENABLED/);
  });

  it("rejects an unknown Polar server", () => {
    expect(() => parseEnv({ ...valid, POLAR_SERVER: "live" })).toThrowError(/POLAR_SERVER/);
  });

  it("accepts sandbox as the Polar server", () => {
    expect(parseEnv({ ...valid, POLAR_SERVER: "sandbox" }).POLAR_SERVER).toBe("sandbox");
  });
});
