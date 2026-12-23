import { type CountryCode, parsePhoneNumberFromString } from "libphonenumber-js/min";

/**
 * A phone number in international form (E.164, like +2347063509207), using
 * the business's country for numbers written the local way ("0706 350
 * 9207" in Nigeria). Null when it is not a valid number.
 */
export function toInternational(phone: string, countryCode: string | null): string | null {
  const country = countryCode && /^[A-Za-z]{2}$/.test(countryCode) ? (countryCode.toUpperCase() as CountryCode) : undefined;
  const cleaned = phone.trim().replace(/^00/, "+");
  const parsed = parsePhoneNumberFromString(cleaned, country);
  return parsed?.isValid() ? parsed.number : null;
}
