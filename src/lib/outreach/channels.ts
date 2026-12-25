import type { TemplateChannel } from "@/config/templates";

/** What Scout found to reach a business, as the outreach panel sees it. */
export type ChannelFacts = {
  emails: number;
  /** International numbers can open WhatsApp; local ones can still be called or texted. */
  phones: { international: string | null }[];
  socials: { network: "instagram" | "facebook" }[];
  forms: number;
  hasAddress: boolean;
};

/** The order Scout prefers: the most direct and most likely to get a reply first. */
export const CHANNEL_ORDER = ["email", "message", "call", "social", "form", "visit"] as const satisfies readonly TemplateChannel[];

/** The channels this business can actually be reached on, in Scout's order. */
export function availableChannels(facts: ChannelFacts): TemplateChannel[] {
  const has: Record<TemplateChannel, boolean> = {
    email: facts.emails > 0,
    message: facts.phones.length > 0,
    call: facts.phones.length > 0,
    social: facts.socials.length > 0,
    form: facts.forms > 0,
    visit: facts.hasAddress,
  };
  return CHANNEL_ORDER.filter((channel) => has[channel]);
}

/**
 * Where outreach should start: email, then WhatsApp, then a call, then an
 * Instagram or Facebook message, then the contact form, then a visit. A
 * phone Scout couldn't put in international form can't open WhatsApp, so
 * a call comes first for it. Null when there is no way to reach them.
 */
export function bestChannel(facts: ChannelFacts): TemplateChannel | null {
  const available = availableChannels(facts);
  if (available[0] === "message" && !facts.phones.some((p) => p.international)) return "call";
  return available[0] ?? null;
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
