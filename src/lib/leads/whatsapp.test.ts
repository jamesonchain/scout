import { describe, expect, it } from "vitest";
import { bestChannel, type ChannelFacts, logChannelFor } from "@/lib/outreach/channels";
import { phoneKind } from "@/lib/outreach/phone-type";
import { collectContacts } from "./contacts";
import { directContacts, reachChannels } from "./reach";
import { leadPhones, markWhatsApp, whatsappReach } from "./whatsapp";

type Lead = {
  phone: string;
  country: string;
  email?: string;
  /** wa.me links on the business's own site. */
  siteWhatsApp?: string;
  /** WhatsApp on its listing, as a social link. */
  listingWhatsApp?: string;
};

/** A lead's contacts, marked the way the lead page and the Leads table mark them. */
function contactsOf(lead: Lead) {
  return markWhatsApp(
    collectContacts({
      business: {
        phone: lead.phone,
        email: lead.email ?? null,
        address: null,
        website: "https://example.com",
        socials: lead.listingWhatsApp ? [{ type: "whatsapp", url: lead.listingWhatsApp }] : null,
      },
      saved: lead.siteWhatsApp
        ? [
            {
              kind: "whatsapp",
              value: lead.siteWhatsApp.replace(/\D/g, ""),
              label: null,
              source: "website",
              sourceUrl: "https://example.com/contact",
              confidence: "high",
              emailKind: null,
            },
          ]
        : [],
    }),
    lead.country,
  );
}

/** The outreach tab's starting channel and the outreach log's "How", for a lead. */
function defaults(lead: Lead) {
  const contacts = contactsOf(lead);
  const facts: ChannelFacts = {
    emails: contacts.filter((c) => c.type === "email").length,
    phones: leadPhones(contacts, lead.country),
    socials: [],
    forms: 0,
    hasAddress: false,
  };
  return { tab: bestChannel(facts), log: logChannelFor(facts) };
}

const usLandline: Lead = { phone: "(512) 472-1234", country: "US" };
const ngWithLink: Lead = { phone: "0803 123 4567", country: "NG", siteWhatsApp: "+234 803 123 4567" };
const ngMobile: Lead = { phone: "0803 123 4567", country: "NG" };
const ukMobile: Lead = { phone: "07911 123456", country: "GB" };

describe("phone line types", () => {
  it("reads mobiles, landlines and toll free numbers for the lead's country", () => {
    expect(phoneKind("0803 123 4567", "NG")).toBe("mobile");
    expect(phoneKind("07911 123456", "GB")).toBe("mobile");
    expect(phoneKind("020 7946 0958", "GB")).toBe("landline");
    expect(phoneKind("0800 123 4567", "GB")).toBe("toll_free");
    expect(phoneKind("+1 800 555 1212", "US")).toBe("toll_free");
    // US and Canadian numbers don't say whether they're a mobile.
    expect(phoneKind("(512) 472-1234", "US")).toBe("unknown");
    expect(phoneKind("12345", "GB")).toBe("unknown");
  });
});

describe("WhatsApp levels", () => {
  it("a US office line is call only: no WhatsApp button, and Call by default", () => {
    const contacts = contactsOf(usLandline);
    expect(whatsappReach(contacts, "US")).toEqual({ level: "call_only", number: null, foundOn: null });
    expect(reachChannels(contacts, "US")).toEqual(["phone"]);
    expect(directContacts(contacts, "US")).toMatchObject({ call: "+15124721234", whatsapp: null, whatsappLevel: "call_only" });
    expect(defaults(usLandline)).toEqual({ tab: "call", log: "phone" });
    // With an email, email comes before the call.
    expect(defaults({ ...usLandline, email: "hello@example.com" })).toEqual({ tab: "email", log: "email" });
  });

  it("a Nigerian mobile with a wa.me link on its site is confirmed, says where, and starts on WhatsApp", () => {
    const contacts = contactsOf(ngWithLink);
    expect(whatsappReach(contacts, "NG")).toEqual({
      level: "confirmed",
      number: "+2348031234567",
      foundOn: "on its website (example.com/contact)",
    });
    // The listed phone is the same number, so it's confirmed too.
    expect(contacts.find((c) => c.type === "phone")).toMatchObject({ whatsapp: "confirmed", phoneKind: "mobile" });
    expect(reachChannels(contacts, "NG")).toEqual(["phone", "whatsapp"]);
    expect(directContacts(contacts, "NG")).toMatchObject({ whatsapp: "+2348031234567", whatsappLevel: "confirmed" });
    expect(defaults(ngWithLink)).toEqual({ tab: "message", log: "whatsapp" });
    // Confirmed WhatsApp comes before email.
    expect(defaults({ ...ngWithLink, email: "hello@example.com" })).toEqual({ tab: "message", log: "whatsapp" });
  });

  it("a Nigerian mobile without a link is possible: Call comes first, and no WhatsApp button on the card", () => {
    const contacts = contactsOf(ngMobile);
    expect(whatsappReach(contacts, "NG")).toEqual({ level: "possible", number: "+2348031234567", foundOn: null });
    expect(reachChannels(contacts, "NG")).toEqual(["phone"]);
    expect(directContacts(contacts, "NG")).toMatchObject({ whatsapp: null, whatsappLevel: "possible" });
    expect(leadPhones(contacts, "NG")).toEqual([{ label: "0803 123 4567", international: "+2348031234567", whatsapp: "possible", foundOn: null, kind: "mobile" }]);
    expect(defaults(ngMobile)).toEqual({ tab: "call", log: "phone" });
    expect(defaults({ ...ngMobile, email: "hello@example.com" })).toEqual({ tab: "email", log: "email" });
  });

  it("a UK mobile is possible, and a UK landline or freephone is call only", () => {
    expect(whatsappReach(contactsOf(ukMobile), "GB").level).toBe("possible");
    expect(defaults(ukMobile)).toEqual({ tab: "call", log: "phone" });
    expect(whatsappReach(contactsOf({ phone: "020 7946 0958", country: "GB" }), "GB").level).toBe("call_only");
    expect(whatsappReach(contactsOf({ phone: "0800 123 4567", country: "GB" }), "GB").level).toBe("call_only");
  });

  it("WhatsApp on the business's listing counts as confirmed, even in the US", () => {
    const lead = { ...usLandline, listingWhatsApp: "https://wa.me/15124721234" };
    const contacts = contactsOf(lead);
    expect(whatsappReach(contacts, "US")).toMatchObject({ level: "confirmed", number: "+15124721234", foundOn: "on its listing" });
    expect(defaults(lead)).toEqual({ tab: "message", log: "whatsapp" });
  });

  it("a mobile in a country where WhatsApp is rarely used for business stays call only", () => {
    expect(whatsappReach(contactsOf({ phone: "+81 90-1234-5678", country: "JP" }), "JP").level).toBe("call_only");
  });
});
