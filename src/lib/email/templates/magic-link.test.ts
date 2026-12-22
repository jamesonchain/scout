import { describe, expect, it } from "vitest";
import { magicLinkEmail } from "./magic-link";

const url = "https://scout.test/api/auth/magic-link/verify?token=abc&callbackURL=%2Foverview";

describe("magicLinkEmail", () => {
  const email = magicLinkEmail({ url, expiresInMinutes: 15 });

  it("has a clear subject", () => {
    expect(email.subject).toBe("Your Scout sign in link");
  });

  it("includes the link with ampersands escaped in the HTML", () => {
    expect(email.html).toContain(url.replace(/&/g, "&amp;"));
    expect(email.html).not.toContain("token=abc&callbackURL");
  });

  it("includes the raw link and expiry in the text version", () => {
    expect(email.text).toContain(url);
    expect(email.text).toContain("15 minutes");
  });
});
