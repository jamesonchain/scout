import { describe, expect, it } from "vitest";
import { availableChannels, bestChannel, type ChannelFacts, logChannelFor, mayUseWhatsApp, noEmailNote } from "./channels";

const none: ChannelFacts = { emails: 0, phones: [], socials: [], forms: 0, hasAddress: false };
const confirmed = { international: "+2348092222268", whatsapp: "confirmed" as const, kind: "mobile" as const };
const possible = { international: "+2348031234567", whatsapp: "possible" as const, kind: "mobile" as const };
const usOffice = { international: "+15124721234", whatsapp: "call_only" as const, kind: "unknown" as const };
const landline = { international: "+442079460958", whatsapp: "call_only" as const, kind: "landline" as const };

describe("outreach channels", () => {
  it("starts with WhatsApp only when the business publishes it, even with an email", () => {
    const facts = { ...none, emails: 1, phones: [confirmed], hasAddress: true };
    expect(availableChannels(facts)).toEqual(["email", "message", "call", "visit"]);
    expect(bestChannel(facts)).toBe("message");
    expect(logChannelFor(facts)).toBe("whatsapp");
    expect(noEmailNote(facts)).toBeNull();
  });

  it("starts with email over a phone that is only possibly on WhatsApp", () => {
    const facts = { ...none, emails: 1, phones: [possible] };
    expect(bestChannel(facts)).toBe("email");
    expect(logChannelFor(facts)).toBe("email");
  });

  it("calls a phone without an email unless WhatsApp is confirmed, and never defaults to email", () => {
    for (const phone of [possible, usOffice, landline, { international: null }]) {
      const facts = { ...none, phones: [phone] };
      expect(bestChannel(facts)).toBe("call");
      expect(logChannelFor(facts)).toBe("phone");
      expect(noEmailNote(facts)).toBe("No email found for this business. Call them instead.");
    }
    expect(bestChannel({ ...none, phones: [confirmed] })).toBe("message");
    expect(noEmailNote({ ...none, phones: [confirmed] })).toBe("No email found for this business. Message them on WhatsApp instead.");
  });

  it("offers no text tab for a line that can't take texts", () => {
    expect(availableChannels({ ...none, phones: [landline] })).toEqual(["call"]);
    expect(availableChannels({ ...none, phones: [{ ...landline, kind: "toll_free" }] })).toEqual(["call"]);
    expect(availableChannels({ ...none, phones: [usOffice] })).toEqual(["message", "call"]);
    expect(mayUseWhatsApp({ phones: [usOffice] })).toBe(false);
    expect(mayUseWhatsApp({ phones: [possible] })).toBe(true);
  });

  it("names the social network Scout found", () => {
    const facts = { ...none, socials: [{ network: "facebook" as const }], hasAddress: true };
    expect(availableChannels(facts)).toEqual(["social", "visit"]);
    expect(logChannelFor(facts)).toBe("facebook");
    expect(noEmailNote(facts)).toBe("No email found for this business. Message them on Facebook instead.");
    expect(noEmailNote({ ...none, socials: [{ network: "instagram" as const }, { network: "facebook" as const }] })).toContain(
      "on Instagram or Facebook instead.",
    );
  });

  it("falls back to the contact form, then a visit, then nothing", () => {
    expect(bestChannel({ ...none, forms: 1, hasAddress: true })).toBe("form");
    expect(logChannelFor({ ...none, forms: 1 })).toBe("other");
    expect(bestChannel({ ...none, hasAddress: true })).toBe("visit");
    expect(logChannelFor({ ...none, hasAddress: true })).toBe("in_person");
    expect(noEmailNote({ ...none, hasAddress: true })).toBe("No email found for this business. Visit them in person instead.");
    expect(bestChannel(none)).toBeNull();
    expect(logChannelFor(none)).toBe("other");
    expect(noEmailNote(none)).toBeNull();
  });
});
