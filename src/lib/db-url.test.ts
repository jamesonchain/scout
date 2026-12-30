import { describe, expect, it } from "vitest";
import { directDatabaseUrl, isLocalDatabaseUrl, isPooledDatabaseUrl } from "./db-url";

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

describe("pooled and direct Neon URLs", () => {
  const pooled = "postgresql://app:secret@ep-quiet-sky-123-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require";
  const direct = "postgresql://app:secret@ep-quiet-sky-123.us-east-2.aws.neon.tech/neondb?sslmode=require";

  it("knows a pooled Neon URL from a direct one", () => {
    expect(isPooledDatabaseUrl(pooled)).toBe(true);
    expect(isPooledDatabaseUrl(direct)).toBe(false);
    expect(isPooledDatabaseUrl("postgres://scout:scout@localhost:54329/scout_test")).toBe(true);
  });

  it("gives migrations the direct host, keeping everything else", () => {
    expect(directDatabaseUrl(pooled)).toBe(direct);
    expect(directDatabaseUrl(direct)).toBe(direct);
    expect(directDatabaseUrl("postgres://scout:scout@localhost:54329/scout_test")).toBe("postgres://scout:scout@localhost:54329/scout_test");
  });
});
