import { describe, expect, it } from "vitest";
import { isOfflineE2e } from "./offline-e2e";

const local = "postgres://scout:scout@localhost:5433/scout_test";
const neon = "postgresql://user:pw@ep-cool-name.eu-central-1.aws.neon.tech/neondb";

describe("isOfflineE2e", () => {
  it("is on with the flag and a local database", () => {
    expect(isOfflineE2e({ SCOUT_E2E_OFFLINE: "1", DATABASE_URL: local })).toBe(true);
  });

  it("never switches on against a remote database", () => {
    expect(isOfflineE2e({ SCOUT_E2E_OFFLINE: "1", DATABASE_URL: neon })).toBe(false);
  });

  it("is off without the flag", () => {
    expect(isOfflineE2e({ DATABASE_URL: local })).toBe(false);
    expect(isOfflineE2e({ SCOUT_E2E_OFFLINE: "true", DATABASE_URL: local })).toBe(false);
    expect(isOfflineE2e({})).toBe(false);
  });
});
