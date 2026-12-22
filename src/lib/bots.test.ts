import { describe, expect, it } from "vitest";
import { isLikelyBot } from "./bots";

describe("isLikelyBot", () => {
  it("lets real browsers through", () => {
    for (const ua of [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
    ]) {
      expect(isLikelyBot(ua)).toBe(false);
    }
  });

  it("flags crawlers, unfurlers and scanners", () => {
    for (const ua of [
      "Googlebot/2.1 (+http://www.google.com/bot.html)",
      "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
      "facebookexternalhit/1.1",
      "Mozilla/5.0 (compatible; Chrome-Lighthouse)",
      "Mozilla/5.0 HeadlessChrome/120.0",
      "curl/8.4.0",
    ]) {
      expect(isLikelyBot(ua)).toBe(true);
    }
  });

  it("treats a missing or tiny user agent as a bot", () => {
    expect(isLikelyBot(null)).toBe(true);
    expect(isLikelyBot("x")).toBe(true);
  });
});
