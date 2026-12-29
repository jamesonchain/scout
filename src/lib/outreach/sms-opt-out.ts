import { POLITE_OPT_OUT } from "@/config/templates";

/** The line carriers and regulators expect in a marketing text, in the countries that ask for it. */
export const SMS_STOP_LINE = "Reply STOP to opt out.";

/**
 * Countries whose rules ask every marketing text to say how to opt out: the
 * US (TCPA and carrier rules), Canada (CASL), the UK (PECR), Australia (Spam
 * Act 2003) and New Zealand (Unsolicited Electronic Messages Act 2007).
 * WhatsApp messages never get the line: there, a person says it politely.
 */
const STOP_COUNTRIES = new Set(["US", "CA", "GB", "AU", "NZ"]);

/** True when a plain SMS to a business in this country should carry SMS_STOP_LINE. */
export function smsNeedsStop(countryCode: string | null | undefined): boolean {
  return Boolean(countryCode && STOP_COUNTRIES.has(countryCode.toUpperCase()));
}

/**
 * The text to send as a plain SMS: the message as written, with the polite
 * opt out swapped for SMS_STOP_LINE where the business's country asks for
 * it (or the line added, when the person wrote their own words).
 */
export function smsText(body: string, countryCode: string | null | undefined): string {
  if (!smsNeedsStop(countryCode) || /\breply stop\b/i.test(body)) return body;
  for (const polite of Object.values(POLITE_OPT_OUT)) {
    if (body.includes(polite)) return body.replace(polite, SMS_STOP_LINE);
  }
  return `${body.trimEnd()} ${SMS_STOP_LINE}`;
}
