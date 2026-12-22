import { describe, expect, it } from "vitest";
import { siteConfig, siteDomain } from "./site";

describe("siteDomain", () => {
  it("strips www and the port", () => {
    expect(siteDomain("https://www.scout.example")).toBe("scout.example");
    expect(siteDomain("http://localhost:3000")).toBe("localhost");
  });
});

describe("siteConfig.supportEmail", () => {
  it("lives on the app's own domain", () => {
    expect(siteConfig.supportEmail).toBe(`support@${siteDomain(siteConfig.url)}`);
  });
});
