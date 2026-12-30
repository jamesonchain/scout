import type { LeadPhone } from "@/lib/outreach/channels";
import { WHATSAPP_COUNTRIES, WHATSAPP_SOURCE_LABELS } from "@/config/whatsapp";
import { toInternational } from "@/lib/outreach/phone";
import { type PhoneKind, phoneKind } from "@/lib/outreach/phone-type";
import type { FoundContact } from "./contacts";

/**
 * How sure Scout is that a business takes WhatsApp:
 * - confirmed: the business publishes it (a wa.me or api.whatsapp.com link
 *   on its site, or WhatsApp on its listing).
 * - possible: a mobile number in a country where businesses commonly use
 *   WhatsApp. It may work, but Call comes first.
 * - call_only: a landline, office, toll free or VoIP line, a number whose
 *   type can't be told (as in the US and Canada), or any number in a
 *   country where WhatsApp is rarely used for business.
 * Scout never asks an outside service whether a number is on WhatsApp:
 * unofficial checkers break WhatsApp's terms.
 */
export type WhatsAppLevel = "confirmed" | "possible" | "call_only";

export type WhatsAppReach = {
  level: WhatsAppLevel;
  /** The number to open in WhatsApp, international form; null for call_only. */
  number: string | null;
  /** Where the business publishes it, for confirmed: "on its website (example.com/contact)". */
  foundOn: string | null;
};

const digitsOf = (value: string) => value.replace(/\D/g, "");

/** A wa.me number is always international. */
const whatsappInternational = (contact: FoundContact) => toInternational(`+${digitsOf(contact.value)}`, null);

function shortPage(detail: string): string {
  return detail.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

/** "on its website (example.com/contact)", "on its listing (OpenStreetMap)". */
export function whatsappFoundOn(contact: Pick<FoundContact, "source" | "sourceDetail">): string {
  const where = WHATSAPP_SOURCE_LABELS[contact.source];
  return contact.sourceDetail ? `${where} (${shortPage(contact.sourceDetail)})` : where;
}

/** Whether a phone of this kind, in this country, may be on WhatsApp without the business saying so. */
export function mayBeOnWhatsApp(kind: PhoneKind, countryCode: string | null): boolean {
  return kind === "mobile" && countryCode !== null && WHATSAPP_COUNTRIES.has(countryCode.toUpperCase());
}

/** The WhatsApp level of one phone number. */
export function phoneWhatsApp(phone: string, countryCode: string | null): { kind: PhoneKind; level: Exclude<WhatsAppLevel, "confirmed"> } {
  const kind = phoneKind(phone, countryCode);
  return { kind, level: mayBeOnWhatsApp(kind, countryCode) ? "possible" : "call_only" };
}

/**
 * Marks each phone and WhatsApp contact with its line type and WhatsApp
 * level. A phone with the same number as a published WhatsApp link is
 * confirmed too. Server only, like phoneKind.
 */
export function markWhatsApp(contacts: FoundContact[], countryCode: string | null): FoundContact[] {
  const published = new Map<string, FoundContact>();
  for (const c of contacts) {
    if (c.type !== "whatsapp") continue;
    const number = whatsappInternational(c);
    if (number) published.set(digitsOf(number).slice(-9), c);
  }
  return contacts.map((c) => {
    if (c.type === "whatsapp") {
      return whatsappInternational(c) ? { ...c, whatsapp: "confirmed" as const, whatsappFoundOn: whatsappFoundOn(c) } : c;
    }
    if (c.type !== "phone") return c;
    const international = toInternational(c.value, countryCode);
    const same = international ? published.get(digitsOf(international).slice(-9)) : undefined;
    const { kind, level } = phoneWhatsApp(c.value, countryCode);
    return same
      ? { ...c, phoneKind: kind, whatsapp: "confirmed" as const, whatsappFoundOn: whatsappFoundOn(same) }
      : { ...c, phoneKind: kind, whatsapp: level };
  });
}

/** The business's best WhatsApp: a published number, else a likely mobile, else none. */
export function whatsappReach(contacts: FoundContact[], countryCode: string | null): WhatsAppReach {
  const marked = contacts.some((c) => c.whatsapp) ? contacts : markWhatsApp(contacts, countryCode);
  const confirmed = marked.find((c) => c.type === "whatsapp" && c.whatsapp === "confirmed") ?? marked.find((c) => c.whatsapp === "confirmed");
  if (confirmed) {
    const number = confirmed.type === "whatsapp" ? whatsappInternational(confirmed) : toInternational(confirmed.value, countryCode);
    return { level: "confirmed", number, foundOn: confirmed.whatsappFoundOn ?? null };
  }
  const possible = marked.find((c) => c.type === "phone" && c.whatsapp === "possible");
  if (possible) return { level: "possible", number: toInternational(possible.value, countryCode), foundOn: null };
  return { level: "call_only", number: null, foundOn: null };
}

/**
 * The phones and WhatsApp numbers to offer in outreach, from contacts
 * markWhatsApp has marked: each with its international form and WhatsApp level.
 */
export function leadPhones(contacts: FoundContact[], countryCode: string | null): LeadPhone[] {
  return contacts.flatMap((c): LeadPhone[] => {
    if (c.type !== "phone" && c.type !== "whatsapp") return [];
    const whatsappLink = c.type === "whatsapp";
    return [
      {
        label: whatsappLink ? `+${digitsOf(c.value)}` : c.value,
        international: whatsappLink ? whatsappInternational(c) : toInternational(c.value, countryCode),
        whatsapp: c.whatsapp ?? "call_only",
        foundOn: c.whatsappFoundOn ?? null,
        ...(c.phoneKind ? { kind: c.phoneKind } : {}),
      },
    ];
  });
}
