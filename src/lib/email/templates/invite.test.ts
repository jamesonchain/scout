import { describe, expect, it } from "vitest";
import { inviteEmail } from "./invite";

describe("inviteEmail", () => {
  const email = inviteEmail({
    inviterName: "Jane",
    workspaceName: "Pixel & Co",
    url: "https://scout.test/invite/tok123",
  });

  it("names the inviter and workspace in the subject", () => {
    expect(email.subject).toBe("Jane invited you to Pixel & Co on Scout");
  });

  it("escapes the workspace name in HTML", () => {
    expect(email.html).toContain("Pixel &amp; Co");
    expect(email.html).not.toContain("Pixel & Co<");
  });

  it("includes the link in both versions", () => {
    expect(email.html).toContain("https://scout.test/invite/tok123");
    expect(email.text).toContain("https://scout.test/invite/tok123");
  });
});
