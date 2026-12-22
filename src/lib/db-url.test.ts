import { describe, expect, it } from "vitest";
import { isLocalDatabaseUrl } from "./db-url";

describe("isLocalDatabaseUrl", () => {
  it.each([
    "postgres://scout:scout@localhost:54329/scout_test",
    "postgresql://u:p@127.0.0.1/db",
    "postgres://u:p@[::1]:5432/db",
  ])("treats %s as local", (url) => expect(isLocalDatabaseUrl(url)).toBe(true));

  it.each([
    "postgresql://u:p@ep-cool-1234.eu-central-1.aws.neon.tech/neondb?sslmode=require",
    "not a url",
    "",
  ])("treats %j as remote", (url) => expect(isLocalDatabaseUrl(url)).toBe(false));
});
