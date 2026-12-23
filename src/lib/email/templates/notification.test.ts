import { describe, expect, it } from "vitest";
import { notificationEmail } from "./notification";

describe("notificationEmail", () => {
  const email = notificationEmail({
    title: "Scan finished: Riley's Roofing & Co",
    body: "Opportunity score 72 with 9 issues.",
    url: "https://scout.test/leads/lead_1",
    settingsUrl: "https://scout.test/settings/notifications",
  });

  it("uses the title as the subject", () => {
    expect(email.subject).toBe("Scan finished: Riley's Roofing & Co");
  });

  it("escapes the title in HTML", () => {
    expect(email.html).toContain("Riley&#39;s Roofing &amp; Co");
  });

  it("links the page and the settings in both versions", () => {
    for (const body of [email.html, email.text]) {
      expect(body).toContain("https://scout.test/leads/lead_1");
      expect(body).toContain("https://scout.test/settings/notifications");
    }
  });

  it("leaves out the body when there is none", () => {
    const bare = notificationEmail({ title: "Hi", url: "https://scout.test/", settingsUrl: "https://scout.test/s" });
    expect(bare.text).toBe("Hi\n\nOpen in Scout: https://scout.test/\n\nChange which emails you get: https://scout.test/s");
  });
});
