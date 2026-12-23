/** The three voices Scout writes a first email in. */
export const OUTREACH_TONES = [
  { id: "friendly", label: "Friendly", description: "Warm and neighbourly, like a note from a local." },
  { id: "direct", label: "Direct", description: "Short and to the point, for busy owners." },
  { id: "expert", label: "Expert", description: "Specific and technical enough to show you know the craft." },
] as const;

export type OutreachTone = (typeof OUTREACH_TONES)[number]["id"];

/** Suggested days to wait after the first email before each follow up. */
export const FOLLOW_UP_DELAYS_DAYS = [3, 7] as const;

/** Subject lines written per lead. */
export const SUBJECT_COUNT = 5;

/** Issues the drafts may mention, most important first. */
export const PITCH_ISSUE_COUNT = 4;

/** Character limits for stored drafts. Models get tighter word targets. */
export const OUTREACH_LIMITS = {
  subject: 80,
  initialBody: 2_000,
  followUpBody: 1_200,
} as const;

/**
 * Limits for WhatsApp and SMS outreach. A finished message (with the link,
 * the sender's name and the opt out) stays under `message`; the model writes
 * the body to the tighter `body` so there is room for those.
 */
export const MESSAGE_LIMITS = {
  message: 300,
  body: 180,
  callScriptPart: 400,
} as const;

/** Times a lead's drafts can be written in 24 hours, so one lead cannot run up AI costs. */
export const OUTREACH_DAILY_LIMIT_PER_LEAD = 5;

/** Placeholders the model writes and Scout fills with exact values. */
export const REPORT_LINK_TOKEN = "{{report_link}}";
export const SENDER_NAME_TOKEN = "{{sender_name}}";
