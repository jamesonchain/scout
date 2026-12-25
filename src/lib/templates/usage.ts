import type { OutreachTemplate } from "@/config/templates";

/** What the person did with a filled template. Each one is logged; copying an address or calling is not. */
export const TEMPLATE_ACTIONS = {
  email_open: { channel: "email", label: "opened in an email app" },
  email_copy: { channel: "email", label: "copied" },
  whatsapp: { channel: "whatsapp", label: "opened in WhatsApp" },
  sms_copy: { channel: "sms", label: "copied as a text message" },
  instagram: { channel: "instagram", label: "copied and opened on Instagram" },
  facebook: { channel: "facebook", label: "copied and opened on Facebook" },
  form: { channel: "other", label: "copied and opened their contact form" },
} as const;
export type TemplateAction = keyof typeof TEMPLATE_ACTIONS;

/** Repeated clicks within this window count as one send. */
export const TEMPLATE_USE_DEDUPE_MS = 10 * 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The follow up Scout suggests: the template's days after today, at 9:00 UTC like hand-picked dates. Null when none follows. */
export function suggestedFollowUp(template: Pick<OutreachTemplate, "followUpDays">, now: Date): Date | null {
  if (template.followUpDays === null) return null;
  const today = Math.floor(now.getTime() / DAY_MS) * DAY_MS;
  return new Date(today + template.followUpDays * DAY_MS + 9 * 60 * 60 * 1000);
}

/** The outreach log note, e.g. "“No website” template, opened in an email app". */
export function templateUseNote(template: Pick<OutreachTemplate, "name">, action: TemplateAction): string {
  return `“${template.name}” template, ${TEMPLATE_ACTIONS[action].label}`;
}
