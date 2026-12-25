import { describe, expect, it } from "vitest";
import { availableChannels, bestChannel, type ChannelFacts, noEmailNote } from "./channels";

const none: ChannelFacts = { emails: 0, phones: [], socials: [], forms: 0, hasAddress: false };

describe("outreach channels", () => {
  it("starts with email when there is one", () => {
    const facts = { ...none, emails: 1, phones: [{ international: "+2348092222268" }], hasAddress: true };
    expect(availableChannels(facts)).toEqual(["email", "message", "call", "visit"]);
    expect(bestChannel(facts)).toBe("email");
    expect(noEmailNote(facts)).toBeNull();
  });

  it("goes to WhatsApp, then a call, without an email", () => {
    expect(bestChannel({ ...none, phones: [{ international: "+2348092222268" }] })).toBe("message");
    expect(noEmailNote({ ...none, phones: [{ international: "+2348092222268" }] })).toBe(
      "No email found for this business. Message them on WhatsApp instead.",
    );
    expect(bestChannel({ ...none, phones: [{ international: null }] })).toBe("call");
  });

  it("names the social network Scout found", () => {
    const facts = { ...none, socials: [{ network: "facebook" as const }], hasAddress: true };
    expect(availableChannels(facts)).toEqual(["social", "visit"]);
    expect(noEmailNote(facts)).toBe("No email found for this business. Message them on Facebook instead.");
    expect(noEmailNote({ ...none, socials: [{ network: "instagram" as const }, { network: "facebook" as const }] })).toContain(
      "on Instagram or Facebook instead.",
    );
  });

  it("falls back to the contact form, then a visit, then nothing", () => {
    expect(bestChannel({ ...none, forms: 1, hasAddress: true })).toBe("form");
    expect(bestChannel({ ...none, hasAddress: true })).toBe("visit");
    expect(noEmailNote({ ...none, hasAddress: true })).toBe("No email found for this business. Visit them in person instead.");
    expect(bestChannel(none)).toBeNull();
    expect(noEmailNote(none)).toBeNull();
  });
});
