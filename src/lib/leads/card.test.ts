import { describe, expect, it } from "vitest";
import { leadCardActions, leadCardBadge } from "./card";
import { directContacts } from "./reach";

describe("leadCardBadge", () => {
  it("shows one badge, the most telling first", () => {
    expect(leadCardBadge({ chain: "KFC", offNiche: true, reachStatus: "reachable" })).toEqual({ label: "Chain", tone: "muted" });
    expect(leadCardBadge({ chain: null, offNiche: true, reachStatus: "reachable" })?.label).toBe("Off niche");
    expect(leadCardBadge({ chain: null, offNiche: false, reachStatus: "reachable" })).toEqual({ label: "Contact found", tone: "success" });
    expect(leadCardBadge({ chain: null, offNiche: false, reachStatus: "none" })?.label).toBe("No contact");
  });

  it("shows nothing before the contact search has run", () => {
    expect(leadCardBadge({ chain: null, offNiche: false, reachStatus: "unchecked" })).toBeNull();
  });
});

describe("leadCardActions", () => {
  it("offers Call, WhatsApp and Email in that order", () => {
    const actions = leadCardActions({
      direct: { phone: "0706 350 9207", call: "+2347063509207", whatsapp: "+2347063509207", whatsappLevel: "confirmed", email: "hello@shop.ng" },
    });
    expect(actions.map((a) => a.label)).toEqual(["Call", "WhatsApp", "Email"]);
    expect(actions.map((a) => a.href)).toEqual(["tel:+2347063509207", "https://wa.me/2347063509207", "mailto:hello@shop.ng"]);
    expect(actions[1]?.external).toBe(true);
  });

  it("leaves out what the business doesn't have", () => {
    expect(leadCardActions({ direct: { phone: null, call: null, whatsapp: null, whatsappLevel: "call_only", email: "a@b.co" } }).map((a) => a.kind)).toEqual(["email"]);
    expect(leadCardActions({ direct: { phone: null, call: null, whatsapp: null, whatsappLevel: "call_only", email: null } })).toEqual([]);
  });
});

describe("directContacts", () => {
  it("prefers a WhatsApp link's number and puts phones in international form", () => {
    const direct = directContacts(
      [
        { type: "phone", value: "0706 350 9207", source: "listing" },
        { type: "whatsapp", value: "2348012345678", source: "website" },
        { type: "email", value: "hi@shop.ng", source: "website" },
      ],
      "NG",
    );
    expect(direct).toEqual({
      phone: "0706 350 9207",
      call: "+2347063509207",
      whatsapp: "+2348012345678",
      whatsappLevel: "confirmed",
      email: "hi@shop.ng",
    });
  });

  it("never offers WhatsApp for a phone alone, even a mobile", () => {
    const direct = directContacts([{ type: "phone", value: "0803 123 4567", source: "listing", whatsapp: "possible" }], "NG");
    expect(direct).toMatchObject({ call: "+2348031234567", whatsapp: null, whatsappLevel: "possible" });
    expect(leadCardActions({ direct }).map((a) => a.kind)).toEqual(["call"]);
  });

  it("keeps a phone that doesn't parse for calling, without WhatsApp", () => {
    expect(directContacts([{ type: "phone", value: "12345", source: "listing" }], "GB")).toEqual({
      phone: "12345",
      call: "12345",
      whatsapp: null,
      whatsappLevel: "call_only",
      email: null,
    });
  });
});
