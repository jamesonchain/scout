import type { TemplateChannel } from "@/config/templates";
import type { OutreachChannelId } from "@/lib/validation/outreach-log";

/** One phone, as the outreach panel sees it. */
export type ChannelPhone = {
  /** International form, for tel: and wa.me links; null when it couldn't be read. */
  international: string | null;
  /** confirmed: the business publishes WhatsApp. possible: a mobile where WhatsApp is common. call_only: anything else. */
  whatsapp?: "confirmed" | "possible" | "call_only";
  /** The line type, when Scout could tell. Landlines, toll free, VoIP and office lines can't take texts. */
  kind?: "mobile" | "landline" | "toll_free" | "voip" | "other" | "unknown";
};

/** A phone as the lead page lists it: as written, plus where its WhatsApp was found when confirmed. */
export type LeadPhone = ChannelPhone & {
  label: string;
  whatsapp: "confirmed" | "possible" | "call_only";
  foundOn?: string | null;
};

/** What Scout found to reach a business, as the outreach panel sees it. */
export type ChannelFacts = {
  emails: number;
  phones: ChannelPhone[];
  socials: { network: "instagram" | "facebook" }[];
  forms: number;
  hasAddress: boolean;
};

/** The order the channels are listed in. */
export const CHANNEL_ORDER = ["email", "message", "call", "social", "form", "visit"] as const satisfies readonly TemplateChannel[];

const TEXTLESS = new Set(["landline", "toll_free", "voip", "other"]);

/** A phone that can take a WhatsApp or text message: published on WhatsApp, or not known to be a line that can't. */
export function canMessage(phone: ChannelPhone): boolean {
  return phone.whatsapp === "confirmed" || phone.whatsapp === "possible" || !TEXTLESS.has(phone.kind ?? "unknown");
}

/** A WhatsApp number the business publishes, which wa.me can open. */
export const hasConfirmedWhatsApp = (facts: Pick<ChannelFacts, "phones">) =>
  facts.phones.some((p) => p.whatsapp === "confirmed" && p.international);

/** Whether any phone may be on WhatsApp, confirmed or not: the message tab says "WhatsApp or SMS", else "SMS". */
export const mayUseWhatsApp = (facts: Pick<ChannelFacts, "phones">) =>
  facts.phones.some((p) => (p.whatsapp === "confirmed" || p.whatsapp === "possible") && p.international);

/** The channels this business can actually be reached on, in Scout's order. */
export function availableChannels(facts: ChannelFacts): TemplateChannel[] {
  const has: Record<TemplateChannel, boolean> = {
    email: facts.emails > 0,
    message: facts.phones.some(canMessage),
    call: facts.phones.length > 0,
    social: facts.socials.length > 0,
    form: facts.forms > 0,
    visit: facts.hasAddress,
  };
  return CHANNEL_ORDER.filter((channel) => has[channel]);
}

/**
 * Where outreach should start: WhatsApp when the business publishes it,
 * then email, then a call, then an Instagram or Facebook message, the
 * contact form or a visit. A phone that may be on WhatsApp still starts
 * with a call. Never email without an email. Null when there is no way
 * to reach them.
 */
export function bestChannel(facts: ChannelFacts): TemplateChannel | null {
  if (hasConfirmedWhatsApp(facts)) return "message";
  if (facts.emails > 0) return "email";
  if (facts.phones.length > 0) return "call";
  return availableChannels(facts).find((c) => c !== "message") ?? null;
}

/** The outreach log's "How" for that starting channel: WhatsApp, email, a phone call and so on. */
export function logChannelFor(facts: ChannelFacts): OutreachChannelId {
  const best = bestChannel(facts);
  switch (best) {
    case "message":
      return "whatsapp";
    case "email":
      return "email";
    case "call":
      return "phone";
    case "social":
      return facts.socials[0]?.network ?? "other";
    case "visit":
      return "in_person";
    default:
      return "other";
  }
}

function socialNames(facts: ChannelFacts): string {
  const names = [...new Set(facts.socials.map((s) => (s.network === "instagram" ? "Instagram" : "Facebook")))];
  return names.join(" or ");
}

/** "No email found for this business. Message them on Facebook instead.", naming the channel Scout did find. */
export function noEmailNote(facts: ChannelFacts): string | null {
  if (facts.emails > 0) return null;
  const instead: Partial<Record<TemplateChannel, string>> = {
    message: "Message them on WhatsApp instead.",
    call: "Call them instead.",
    social: `Message them on ${socialNames(facts)} instead.`,
    form: "Use the contact form on their website instead.",
    visit: "Visit them in person instead.",
  };
  const best = bestChannel(facts);
  return best && instead[best] ? `No email found for this business. ${instead[best]}` : null;
}
