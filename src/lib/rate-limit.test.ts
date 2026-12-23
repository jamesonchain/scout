import { describe, expect, it } from "vitest";
import { clientIp, decide, rateLimitMessage } from "./rate-limit";

const now = new Date("2026-12-24T12:00:00Z");
const in90s = new Date(now.getTime() + 90_000);

describe("decide", () => {
  it("allows up to the limit", () => {
    expect(decide(3, 3, in90s, now)).toEqual({ allowed: true, remaining: 0, retryAfterSeconds: 0 });
    expect(decide(1, 3, in90s, now).remaining).toBe(2);
  });

  it("refuses past the limit and says how long to wait", () => {
    expect(decide(4, 3, in90s, now)).toEqual({ allowed: false, remaining: 0, retryAfterSeconds: 90 });
  });

  it("never asks to wait less than a second", () => {
    expect(decide(4, 3, now, now).retryAfterSeconds).toBe(1);
  });
});

describe("rateLimitMessage", () => {
  it("rounds up to whole minutes", () => {
    expect(rateLimitMessage(90)).toBe("You're going a bit fast. Try again in 2 minutes.");
    expect(rateLimitMessage(60)).toBe("You're going a bit fast. Try again in 1 minute.");
  });

  it("says seconds for short waits", () => {
    expect(rateLimitMessage(5)).toContain("few seconds");
  });
});

describe("clientIp", () => {
  it("prefers the address Netlify saw the connection from", () => {
    const headers = new Headers({ "x-nf-client-connection-ip": "192.0.2.4", "x-forwarded-for": "203.0.113.9" });
    expect(clientIp(headers)).toBe("192.0.2.4");
  });

  it("takes the first forwarded address", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }))).toBe("203.0.113.9");
  });

  it("falls back to x-real-ip, then a shared bucket", () => {
    expect(clientIp(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});
