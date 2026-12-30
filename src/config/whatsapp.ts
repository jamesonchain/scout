/**
 * Countries where small businesses commonly take WhatsApp messages, so a
 * mobile number there may well be on WhatsApp. Elsewhere (the US and
 * Canada most of all, where business numbers are mostly office lines and
 * customers text or call) Scout offers WhatsApp only when the business
 * publishes it. ISO 3166-1 alpha-2.
 */
export const WHATSAPP_COUNTRIES: ReadonlySet<string> = new Set([
  // Africa
  "NG", "GH", "KE", "ZA", "EG", "MA", "TZ", "UG", "CM", "CI", "SN", "ZW", "ZM", "RW", "BJ", "TG", "MW", "BW", "NA",
  // Latin America
  "BR", "MX", "AR", "CO", "CL", "PE", "VE", "EC", "BO", "PY", "UY", "CR", "PA", "GT", "HN", "SV", "NI", "DO",
  // Europe
  "GB", "IE", "ES", "PT", "IT", "DE", "NL", "BE", "CH", "AT",
  // The Middle East and Asia
  "AE", "SA", "QA", "KW", "BH", "OM", "JO", "LB", "IL", "TR", "IN", "PK", "BD", "LK", "NP", "ID", "MY", "SG", "HK",
]);

/** Where a WhatsApp number was found, as the lead page says it. */
export const WHATSAPP_SOURCE_LABELS = {
  website: "on its website",
  listing: "on its listing",
  brand: "on its public profile",
} as const;
