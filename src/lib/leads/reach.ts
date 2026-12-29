import { toInternational } from "@/lib/outreach/phone";
import type { FoundContact } from "./contacts";

/** Every way Scout can tell you to reach a business, in the order they are shown. */
export const REACH_CHANNELS = ["email", "phone", "whatsapp", "instagram", "facebook", "form"] as const;
export type ReachChannel = (typeof REACH_CHANNELS)[number];

export const REACH_LABELS: Record<ReachChannel, string> = {
  email: "Email",
  phone: "Phone",
  whatsapp: "WhatsApp",
  instagram: "Instagram DM",
  facebook: "Facebook message",
  form: "Contact form",
};

/**
 * reachable: at least one channel. none: Scout looked everywhere it can and
 * found nothing. unchecked: no channel yet, and the contact search hasn't run.
 */
export type ReachStatus = "reachable" | "none" | "unchecked";

/**
 * The real channels among a business's contacts: an email, a phone, a
 * WhatsApp link (or a phone in international form, which wa.me can open),
 * an Instagram or Facebook page to message, or a contact form on its site.
 * An address, a person's name or another kind of profile is not a channel.
 */
export function reachChannels(contacts: FoundContact[], countryCode: string | null): ReachChannel[] {
  const found = new Set<ReachChannel>();
  for (const contact of contacts) {
    if (contact.type === "email") found.add("email");
    else if (contact.type === "form") found.add("form");
    else if (contact.type === "whatsapp") found.add("whatsapp");
    else if (contact.type === "phone") {
      found.add("phone");
      if (toInternational(contact.value, countryCode)) found.add("whatsapp");
    } else if (contact.type === "social" && (contact.label === "instagram" || contact.label === "facebook")) {
      found.add(contact.label);
    }
  }
  return REACH_CHANNELS.filter((channel) => found.has(channel));
}

/** The first phone, WhatsApp number and email to act on, ready for tel:, wa.me and mailto: links. */
export type DirectContacts = {
  /** The phone as listed, for display. */
  phone: string | null;
  /** The same phone in international form when it parses, else as listed. */
  call: string | null;
  /** An international number wa.me can open. */
  whatsapp: string | null;
  email: string | null;
};

/**
 * One of each direct channel, chosen the way the lead page chooses them: a
 * WhatsApp link's number first, then a phone that parses as international.
 */
export function directContacts(contacts: FoundContact[], countryCode: string | null): DirectContacts {
  const phone = contacts.find((c) => c.type === "phone")?.value ?? null;
  const wa = contacts.find((c) => c.type === "whatsapp");
  const phoneIntl = phone ? toInternational(phone, countryCode) : null;
  return {
    phone,
    call: phone ? (phoneIntl ?? phone) : null,
    whatsapp: (wa ? toInternational(`+${wa.value.replace(/\D/g, "")}`, null) : null) ?? phoneIntl,
    email: contacts.find((c) => c.type === "email")?.value ?? null,
  };
}

/** Where a lead stands: some channel, none after a full search, or not searched yet. */
export function reachStatus(channels: ReachChannel[], checked: boolean): ReachStatus {
  if (channels.length > 0) return "reachable";
  return checked ? "none" : "unchecked";
}

/** "Email, Phone and WhatsApp", or "No contact found". */
export function describeReach(channels: ReachChannel[]): string {
  const labels = channels.map((channel) => REACH_LABELS[channel]);
  if (labels.length === 0) return "No contact found";
  if (labels.length === 1) return labels[0]!;
  return `${labels.slice(0, -1).join(", ")} and ${labels.at(-1)}`;
}
