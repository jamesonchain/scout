import { describe, expect, it } from "vitest";
import { recommendTemplate } from "./recommend";

const lead = { hasWebsite: true, topIssueCategory: null, sentOnChannel: 0 };

describe("recommendTemplate", () => {
  it("matches the first email to the lead", () => {
    expect(recommendTemplate("email", { ...lead, hasWebsite: false })).toBe("no_website");
    expect(recommendTemplate("email", { ...lead, topIssueCategory: "mobile" })).toBe("mobile");
    expect(recommendTemplate("email", { ...lead, topIssueCategory: "speed" })).toBe("mobile");
    expect(recommendTemplate("email", { ...lead, topIssueCategory: "seo" })).toBe("google");
    expect(recommendTemplate("email", { ...lead, topIssueCategory: "design" })).toBe("weak_site");
    expect(recommendTemplate("email", lead)).toBe("weak_site");
  });

  it("moves through the follow ups as emails go out", () => {
    expect(recommendTemplate("email", { ...lead, sentOnChannel: 1 })).toBe("follow_up_1");
    expect(recommendTemplate("email", { ...lead, sentOnChannel: 2 })).toBe("follow_up_2");
    expect(recommendTemplate("email", { ...lead, sentOnChannel: 3 })).toBe("breakup");
    expect(recommendTemplate("email", { ...lead, sentOnChannel: 9 })).toBe("breakup");
  });

  it("recommends the opener, then the follow up, for messages", () => {
    expect(recommendTemplate("message", lead)).toBe("message_opener");
    expect(recommendTemplate("message", { ...lead, sentOnChannel: 1 })).toBe("message_follow_up");
  });

  it("uses the direct message on Instagram and Facebook", () => {
    expect(recommendTemplate("social", lead)).toBe("social_dm");
  });

  it("uses the contact form message for forms", () => {
    expect(recommendTemplate("form", lead)).toBe("form_message");
  });

  it("uses the walk in script for visits", () => {
    expect(recommendTemplate("visit", lead)).toBe("walk_in");
  });

  it("always uses the call script for calls", () => {
    expect(recommendTemplate("call", { ...lead, sentOnChannel: 4 })).toBe("call_script");
  });

  it("recommends “Reply: they answered” once the lead wrote back", () => {
    expect(recommendTemplate("email", { ...lead, sentOnChannel: 1, replied: true })).toBe("reply");
    expect(recommendTemplate("message", { ...lead, sentOnChannel: 1, replied: true })).toBe("message_reply");
  });
});
