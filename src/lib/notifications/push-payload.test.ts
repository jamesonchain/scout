import { describe, expect, it } from "vitest";
import { buildPushPayload, isGoneSubscription, PUSH_BODY_MAX } from "./push-payload";

describe("buildPushPayload", () => {
  it("carries the title, body and in-app link", () => {
    expect(
      buildPushPayload({ type: "report_opened", title: "Report opened", body: "Toothbar", href: "/leads/lead_1" }),
    ).toEqual({ title: "Report opened", body: "Toothbar", url: "/leads/lead_1", tag: "report_opened" });
  });

  it("uses a custom tag when given", () => {
    expect(buildPushPayload({ type: "scan_finished", title: "t", tag: "scan:lead_1" }).tag).toBe("scan:lead_1");
  });

  it("opens the overview when the link is missing or not in the app", () => {
    expect(buildPushPayload({ type: "credits_low", title: "t" }).url).toBe("/overview");
    expect(buildPushPayload({ type: "credits_low", title: "t", href: "https://evil.example" }).url).toBe("/overview");
  });

  it("cuts long bodies", () => {
    const { body } = buildPushPayload({ type: "scan_finished", title: "t", body: "a".repeat(1000) });
    expect(body).toHaveLength(PUSH_BODY_MAX);
    expect(body.endsWith("…")).toBe(true);
  });
});

describe("isGoneSubscription", () => {
  it("is true only for 404 and 410", () => {
    expect(isGoneSubscription(404)).toBe(true);
    expect(isGoneSubscription(410)).toBe(true);
    expect(isGoneSubscription(429)).toBe(false);
    expect(isGoneSubscription(undefined)).toBe(false);
  });
});
