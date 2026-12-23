import { describe, expect, it } from "vitest";
import { DEFAULT_SUPPORT_EMAIL, siteConfig, supportEmailFrom, siteDomain } from "./site";

describe("siteDomain", () => {
  it("strips www and the port", () => {
    expect(siteDomain("https://www.scout.example")).toBe("scout.example");
    expect(siteDomain("http://localhost:3000")).toBe("localhost");
  });
});

describe("supportEmailFrom", () => {
  it("uses SUPPORT_EMAIL when it is an email address", () => {
    expect(supportEmailFrom(" help@agency.co ")).toBe("help@agency.co");
  });

  it("falls back to Scout's inbox when unset or invalid", () => {
    expect(supportEmailFrom(undefined)).toBe(DEFAULT_SUPPORT_EMAIL);
    expect(supportEmailFrom("")).toBe(DEFAULT_SUPPORT_EMAIL);
    expect(supportEmailFrom("support@localhost")).toBe(DEFAULT_SUPPORT_EMAIL);
  });

  it("is never built from the app URL", () => {
    expect(siteConfig.supportEmail).not.toContain("localhost");
    expect(DEFAULT_SUPPORT_EMAIL).toBe("support@tryscout.website");
  });
});
