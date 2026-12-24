import { z } from "zod";

export const OUTREACH_CHANNELS = {
  email: "Email",
  whatsapp: "WhatsApp",
  sms: "SMS",
  phone: "Phone call",
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  in_person: "In person",
  other: "Other",
} as const;

export const OUTREACH_STATUSES = {
  sent: "Sent, waiting",
  replied: "Replied",
  no_reply: "No reply",
  bounced: "Bounced",
  not_interested: "Not interested",
  meeting_booked: "Meeting booked",
} as const;

export type OutreachChannelId = keyof typeof OUTREACH_CHANNELS;
export type OutreachStatusId = keyof typeof OUTREACH_STATUSES;

const DAY_MS = 24 * 60 * 60 * 1000;

/** One entry in a lead's outreach log, as the form sends it. The follow up is a date, at 9:00 UTC. */
export const outreachLogSchema = z
  .object({
    channel: z.enum(Object.keys(OUTREACH_CHANNELS) as [OutreachChannelId, ...OutreachChannelId[]], {
      error: "Choose how you reached them.",
    }),
    status: z.enum(Object.keys(OUTREACH_STATUSES) as [OutreachStatusId, ...OutreachStatusId[]], {
      error: "Choose what happened.",
    }),
    note: z
      .string()
      .trim()
      .max(500, "Keep the note under 500 characters.")
      .transform((v) => (v === "" ? null : v)),
    followUpOn: z
      .string()
      .trim()
      .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Pick a date.")
      .transform((v) => (v === "" ? null : new Date(`${v}T09:00:00.000Z`))),
  })
  .superRefine((value, ctx) => {
    if (!value.followUpOn) return;
    const today = new Date(Math.floor(Date.now() / DAY_MS) * DAY_MS);
    if (Number.isNaN(value.followUpOn.getTime()) || value.followUpOn < today) {
      ctx.addIssue({ code: "custom", path: ["followUpOn"], message: "Pick today or a later date." });
    } else if (value.followUpOn.getTime() > today.getTime() + 365 * DAY_MS) {
      ctx.addIssue({ code: "custom", path: ["followUpOn"], message: "Pick a date within a year." });
    }
  });

export type OutreachLogInput = z.output<typeof outreachLogSchema>;
