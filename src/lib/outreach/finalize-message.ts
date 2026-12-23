import { MESSAGE_LIMITS, REPORT_LINK_TOKEN, SENDER_NAME_TOKEN } from "@/config/outreach";

/** The opt out every message ends with, long and short. */
export const MESSAGE_OPT_OUT = "Reply \"stop\" and I won't message again.";
export const MESSAGE_OPT_OUT_SHORT = "Reply \"stop\" to opt out.";

const PLACEHOLDERS = /\{\{[^}]*\}\}|\[(?:your name|report link|link|name|business name)\]/gi;

function clean(raw: string): string {
  return raw
    .replace(REPORT_LINK_TOKEN, "")
    .replace(SENDER_NAME_TOKEN, "")
    .replace(PLACEHOLDERS, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.?!])/g, "$1")
    .trim();
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "));
  return end > max / 2 ? cut.slice(0, end + 1) : `${cut.replace(/\s+\S*$/, "")}…`;
}

/**
 * Turns a model or template message into one ready to send by WhatsApp or
 * SMS: one paragraph, the report link when there is one, the sender's name
 * (and business when it fits) and an opt out, all within 300 characters.
 * When space is short the business name goes first, then the long opt out,
 * and only then is the body shortened. The opt out is never dropped.
 */
export function finalizeMessage(
  raw: string,
  values: { reportUrl: string | null; senderName: string; businessName?: string | null },
): string {
  const body = clean(raw);
  const link = values.reportUrl ? `\n${values.reportUrl}` : "";
  const business =
    values.businessName && values.businessName.trim() !== values.senderName.trim() ? `, ${values.businessName.trim()}` : "";

  for (const [who, optOut] of [
    [business, MESSAGE_OPT_OUT],
    ["", MESSAGE_OPT_OUT],
    ["", MESSAGE_OPT_OUT_SHORT],
  ] as const) {
    const tail = `${link}\n– ${values.senderName}${who}\n${optOut}`;
    if (body.length + tail.length <= MESSAGE_LIMITS.message) return `${body}${tail}`;
  }
  const tail = `${link}\n– ${values.senderName}\n${MESSAGE_OPT_OUT_SHORT}`;
  return `${clip(body, MESSAGE_LIMITS.message - tail.length)}${tail}`;
}
