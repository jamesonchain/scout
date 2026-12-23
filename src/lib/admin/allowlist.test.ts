import { describe, expect, it } from "vitest";
import { isAdmin, parseAdminEmails } from "./allowlist";

describe("parseAdminEmails", () => {
  it("splits on commas and whitespace and lowercases", () => {
    expect([...parseAdminEmails(" Ada@Example.com,bo@example.com  cy@example.com ")]).toEqual([
      "ada@example.com",
      "bo@example.com",
      "cy@example.com",
    ]);
  });

  it("admits nobody when unset or blank", () => {
    expect(parseAdminEmails(undefined).size).toBe(0);
    expect(parseAdminEmails("").size).toBe(0);
    expect(parseAdminEmails(" , ").size).toBe(0);
  });
});

describe("isAdmin", () => {
  const list = "ada@example.com";

  it("admits a verified address on the list, in any case", () => {
    expect(isAdmin({ email: "ADA@example.com", emailVerified: true }, list)).toBe(true);
  });

  it("refuses an unverified address", () => {
    expect(isAdmin({ email: "ada@example.com", emailVerified: false }, list)).toBe(false);
  });

  it("refuses anyone not on the list", () => {
    expect(isAdmin({ email: "eve@example.com", emailVerified: true }, list)).toBe(false);
    expect(isAdmin(null, list)).toBe(false);
  });

  it("does not match lookalike addresses", () => {
    expect(isAdmin({ email: "ada@example.com.evil.test", emailVerified: true }, list)).toBe(false);
  });
});
