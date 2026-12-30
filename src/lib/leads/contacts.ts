import type { Confidence } from "@/lib/contacts/confidence";
import { isPersonalProfile } from "@/lib/contacts/private";
import { whatsappNumber } from "@/lib/contacts/socials";

export type FoundContact = {
  type: "phone" | "email" | "whatsapp" | "form" | "social" | "person" | "address" | "website";
  value: string;
  /** Where Scout found it: the listing, the website or the brand profile. */
  source: "listing" | "website" | "brand";
  /** For socials, the network, e.g. "instagram"; for people, their role. */
  label?: string;
  href?: string;
  /** How sure Scout is that it reaches the business; missing for plain listing facts like the address. */
  confidence?: Confidence;
  /** For emails: a shared inbox (info@) or a person's address. */
  emailKind?: "role" | "named";
  /** The page it was on, or the listing's name. */
  sourceDetail?: string;
  /** For phones: the line type, from libphonenumber (set on the server by markWhatsApp). */
  phoneKind?: "mobile" | "landline" | "toll_free" | "voip" | "other" | "unknown";
  /**
   * For phones and WhatsApp numbers: whether the business publishes it on
   * WhatsApp (confirmed), it may be on WhatsApp (possible: a mobile where
   * WhatsApp is common), or it's for calls only. Set on the server by markWhatsApp.
   */
  whatsapp?: "confirmed" | "possible" | "call_only";
  /** For confirmed WhatsApp: where the business publishes it, "on its website (example.com/contact)". */
  whatsappFoundOn?: string;
};

/** A contact saved by enrichment (business_contacts). */
export type SavedContact = {
  kind: "email" | "phone" | "whatsapp" | "form" | "social" | "person";
  value: string;
  label: string | null;
  source: "website" | "listing";
  sourceUrl: string | null;
  confidence: Confidence;
  emailKind: "role" | "named" | null;
};

type Input = {
  business: {
    phone: string | null;
    email: string | null;
    address: string | null;
    website: string | null;
    socials?: { type: string; url: string }[] | null;
  };
  site?: { phoneLinks: string[]; emailLinks: string[]; socials: { type: string; url: string }[] } | null;
  brand?: { socials: { type: string; url: string }[] } | null;
  /** What enrichment found, listed first. */
  saved?: SavedContact[];
};

const digits = (value: string) => value.replace(/[^\d]/g, "").replace(/^1(?=\d{10}$)/, "");
const tel = (value: string) => `tel:${value.replace(/[^\d+]/g, "")}`;

/**
 * Every way to reach a business that Scout found, without duplicates:
 * phone numbers compare by digits, emails case-insensitively, socials by
 * network. Saved enrichment contacts come first, with their confidence;
 * listing and scan details fill in what enrichment did not find.
 */
export function collectContacts({ business, site, brand, saved = [] }: Input): FoundContact[] {
  const out: FoundContact[] = [];
  const phones = new Set<string>();
  const emails = new Set<string>();
  const networks = new Set<string>();
  const others = new Set<string>();

  const addPhone = (value: string, source: FoundContact["source"], extra: Partial<FoundContact> = {}) => {
    const key = digits(value);
    if (key.length < 7 || phones.has(key)) return;
    phones.add(key);
    out.push({ type: "phone", value, source, href: tel(value), ...extra });
  };
  const addEmail = (value: string, source: FoundContact["source"], extra: Partial<FoundContact> = {}) => {
    const key = value.trim().toLowerCase();
    if (!key.includes("@") || emails.has(key)) return;
    emails.add(key);
    out.push({ type: "email", value: key, source, href: `mailto:${key}`, ...extra });
  };
  const addSocial = (social: { type: string; url: string }, source: FoundContact["source"], extra: Partial<FoundContact> = {}) => {
    const network = social.type.toLowerCase();
    // WhatsApp on a listing or a page's social links is a WhatsApp number the business publishes.
    const wa = whatsappNumber(social.url);
    if (network === "whatsapp" || wa) {
      if (!wa || others.has(`whatsapp:${wa}`)) return;
      others.add(`whatsapp:${wa}`);
      out.push({ type: "whatsapp", value: wa, source, href: `https://wa.me/${wa}`, ...extra });
      return;
    }
    if (networks.has(network) || !/^https?:\/\//.test(social.url)) return;
    networks.add(network);
    out.push({ type: "social", value: social.url, label: network, source, href: social.url, ...extra });
  };

  for (const contact of saved) {
    const extra: Partial<FoundContact> = {
      confidence: contact.confidence,
      ...(contact.sourceUrl ? { sourceDetail: contact.sourceUrl } : {}),
      ...(contact.emailKind ? { emailKind: contact.emailKind } : {}),
    };
    if (contact.kind === "phone") addPhone(contact.value, contact.source, extra);
    else if (contact.kind === "email") addEmail(contact.value, contact.source, extra);
    else if (contact.kind === "social") addSocial({ type: contact.label ?? "profile", url: contact.value }, contact.source, extra);
    else if (!others.has(`${contact.kind}:${contact.kind === "whatsapp" ? contact.value.replace(/\D/g, "") : contact.value}`)) {
      others.add(`${contact.kind}:${contact.kind === "whatsapp" ? contact.value.replace(/\D/g, "") : contact.value}`);
      out.push({
        type: contact.kind,
        value: contact.value,
        source: contact.source,
        ...(contact.label ? { label: contact.label } : {}),
        ...(contact.kind === "whatsapp" ? { href: `https://wa.me/${contact.value.replace(/\D/g, "")}` } : {}),
        ...(contact.kind === "form" ? { href: contact.value } : {}),
        ...extra,
      });
    }
  }

  if (business.phone) addPhone(business.phone, "listing");
  for (const phone of site?.phoneLinks ?? []) addPhone(phone, "website");
  if (business.email) addEmail(business.email, "listing");
  for (const email of site?.emailLinks ?? []) addEmail(email, "website");
  if (business.address) out.push({ type: "address", value: business.address, source: "listing" });
  for (const social of site?.socials ?? []) addSocial(social, "website");
  for (const social of business.socials ?? []) addSocial(social, "listing");
  // The brand profile is gathered by a third party, not published by the
  // business itself: leave out profiles of private people.
  for (const social of brand?.socials ?? []) if (!isPersonalProfile(social.url)) addSocial(social, "brand");
  return out;
}
