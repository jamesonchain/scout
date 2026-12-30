import { describe, expect, it } from "vitest";
import type { FoundContact } from "./contacts";
import { describeReach, reachChannels, reachStatus } from "./reach";

const c = (contact: Partial<FoundContact> & Pick<FoundContact, "type" | "value">): FoundContact => ({ source: "listing", ...contact });

describe("reachChannels", () => {
  it("is empty when only an address and a person are known", () => {
    expect(reachChannels([c({ type: "address", value: "1 Main St" }), c({ type: "person", value: "Ada Obi" })], "NG")).toEqual([]);
  });

  it("never counts a phone as WhatsApp on its own, only a published number", () => {
    expect(reachChannels([c({ type: "phone", value: "0706 350 9207" })], "NG")).toEqual(["phone"]);
    expect(reachChannels([c({ type: "phone", value: "0706 350 9207", whatsapp: "possible" })], "NG")).toEqual(["phone"]);
    expect(reachChannels([c({ type: "phone", value: "0706 350 9207", whatsapp: "confirmed" })], "NG")).toEqual(["phone", "whatsapp"]);
    expect(reachChannels([c({ type: "whatsapp", value: "2347063509207" })], "NG")).toEqual(["whatsapp"]);
  });

  it("leaves out WhatsApp when the phone can't be read as international", () => {
    expect(reachChannels([c({ type: "phone", value: "555 0100" })], null)).toEqual(["phone"]);
  });

  it("counts Instagram and Facebook pages but not other profiles", () => {
    const contacts = [
      c({ type: "social", value: "https://instagram.com/studio", label: "instagram" }),
      c({ type: "social", value: "https://facebook.com/studio", label: "facebook" }),
      c({ type: "social", value: "https://x.com/studio", label: "twitter" }),
    ];
    expect(reachChannels(contacts, "US")).toEqual(["instagram", "facebook"]);
  });

  it("lists channels in a fixed order without duplicates", () => {
    const contacts = [
      c({ type: "form", value: "https://a.com/contact" }),
      c({ type: "email", value: "hi@a.com" }),
      c({ type: "email", value: "sales@a.com" }),
      c({ type: "whatsapp", value: "2347063509207" }),
    ];
    expect(reachChannels(contacts, null)).toEqual(["email", "whatsapp", "form"]);
  });
});

describe("reachStatus", () => {
  it("is reachable with any channel, checked or not", () => {
    expect(reachStatus(["email"], false)).toBe("reachable");
  });
  it("separates a finished search that found nothing from one not run yet", () => {
    expect(reachStatus([], true)).toBe("none");
    expect(reachStatus([], false)).toBe("unchecked");
  });
});

describe("describeReach", () => {
  it("reads as a sentence", () => {
    expect(describeReach([])).toBe("No contact found");
    expect(describeReach(["phone"])).toBe("Phone");
    expect(describeReach(["email", "phone", "whatsapp"])).toBe("Email, Phone and WhatsApp");
  });
});
