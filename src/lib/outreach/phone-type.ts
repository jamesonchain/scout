import { type CountryCode, parsePhoneNumberFromString } from "libphonenumber-js/max";

/**
 * What kind of line a number is. unknown: libphonenumber can't tell a
 * mobile from a landline, as in the US and Canada, or the number doesn't
 * parse.
 */
export type PhoneKind = "mobile" | "landline" | "toll_free" | "voip" | "other" | "unknown";

/**
 * The line type of a number, read with libphonenumber's full metadata for
 * the business's country. Server only: the metadata is large.
 */
export function phoneKind(phone: string, countryCode: string | null): PhoneKind {
  const country = countryCode && /^[A-Za-z]{2}$/.test(countryCode) ? (countryCode.toUpperCase() as CountryCode) : undefined;
  const parsed = parsePhoneNumberFromString(phone.trim().replace(/^00/, "+"), country);
  if (!parsed?.isValid()) return "unknown";
  switch (parsed.getType()) {
    case "MOBILE":
      return "mobile";
    case "FIXED_LINE":
      return "landline";
    case "TOLL_FREE":
    case "PREMIUM_RATE":
    case "SHARED_COST":
      return "toll_free";
    case "VOIP":
      return "voip";
    case "PERSONAL_NUMBER":
    case "UAN":
    case "PAGER":
    case "VOICEMAIL":
      return "other";
    default:
      return "unknown";
  }
}
