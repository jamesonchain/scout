import type { TemplateChannel, TemplateId } from "@/config/templates";

export type RecommendInput = {
  hasWebsite: boolean;
  /** Category of the top pitch issue, when the site was scanned. */
  topIssueCategory: string | null;
  /** Earlier outreach on this channel that got no reply. */
  sentOnChannel: number;
  /** The latest outreach logged on this channel is marked replied. */
  replied?: boolean;
};

/** The first email that fits the lead best. */
function firstEmail({ hasWebsite, topIssueCategory }: RecommendInput): TemplateId {
  if (!hasWebsite) return "no_website";
  if (topIssueCategory === "mobile" || topIssueCategory === "speed") return "mobile";
  if (topIssueCategory === "seo") return "google";
  return "weak_site";
}

const EMAIL_SEQUENCE: TemplateId[] = ["follow_up_1", "follow_up_2", "breakup"];

/**
 * The template Scout marks as recommended: the first message that fits the
 * lead, then the next follow up in the sequence once earlier ones went out,
 * and the reply once the lead has written back.
 */
export function recommendTemplate(channel: TemplateChannel, input: RecommendInput): TemplateId {
  if (channel === "call") return "call_script";
  if (channel === "social") return "social_dm";
  if (channel === "visit") return "walk_in";
  if (channel === "form") return "form_message";
  if (channel === "message") return input.replied ? "message_reply" : input.sentOnChannel > 0 ? "message_follow_up" : "message_opener";
  if (input.replied) return "reply";
  if (input.sentOnChannel === 0) return firstEmail(input);
  return EMAIL_SEQUENCE[Math.min(input.sentOnChannel, EMAIL_SEQUENCE.length) - 1]!;
}
