/**
 * Currencies a quote can be priced in. All have two decimal places, so
 * amounts are stored in minor units (cents, kobo, pence) like every other
 * price in Scout. Each is formatted the way its home country writes it.
 */
export const QUOTE_CURRENCIES = {
  usd: { label: "US dollar", locale: "en-US" },
  gbp: { label: "British pound", locale: "en-GB" },
  eur: { label: "Euro", locale: "en-IE" },
  cad: { label: "Canadian dollar", locale: "en-CA" },
  aud: { label: "Australian dollar", locale: "en-AU" },
  nzd: { label: "New Zealand dollar", locale: "en-NZ" },
  ngn: { label: "Nigerian naira", locale: "en-NG" },
  ghs: { label: "Ghanaian cedi", locale: "en-GH" },
  kes: { label: "Kenyan shilling", locale: "en-KE" },
  zar: { label: "South African rand", locale: "en-ZA" },
  inr: { label: "Indian rupee", locale: "en-IN" },
} as const;

export type QuoteCurrency = keyof typeof QUOTE_CURRENCIES;
export const QUOTE_CURRENCY_CODES = Object.keys(QUOTE_CURRENCIES) as QuoteCurrency[];
export const FALLBACK_CURRENCY: QuoteCurrency = "usd";

/** Euro area countries, by ISO 3166 code. */
const EURO_COUNTRIES = new Set(["AT", "BE", "HR", "CY", "EE", "FI", "FR", "DE", "GR", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PT", "SK", "SI", "ES"]);

const COUNTRY_CURRENCY: Record<string, QuoteCurrency> = {
  US: "usd",
  GB: "gbp",
  CA: "cad",
  AU: "aud",
  NZ: "nzd",
  NG: "ngn",
  GH: "ghs",
  KE: "kes",
  ZA: "zar",
  IN: "inr",
};

export const isQuoteCurrency = (value: string | null | undefined): value is QuoteCurrency =>
  Boolean(value && value in QUOTE_CURRENCIES);

/** The currency people are paid in, in a country; US dollars where Scout doesn't list the local one. */
export function currencyForCountry(countryCode: string | null | undefined): QuoteCurrency {
  const code = countryCode?.trim().toUpperCase();
  if (!code) return FALLBACK_CURRENCY;
  if (EURO_COUNTRIES.has(code)) return "eur";
  return COUNTRY_CURRENCY[code] ?? FALLBACK_CURRENCY;
}

/**
 * Minor units as the currency's own country writes them: "$1,250",
 * "£980.50", "₦450,000", "₹1,25,000". Whole amounts drop the decimals.
 */
export function formatCurrency(cents: number, currency: string): string {
  const code = isQuoteCurrency(currency.toLowerCase()) ? (currency.toLowerCase() as QuoteCurrency) : FALLBACK_CURRENCY;
  return new Intl.NumberFormat(QUOTE_CURRENCIES[code].locale, {
    style: "currency",
    currency: code.toUpperCase(),
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/** The symbol a price field shows before the amount: "$", "£", "₦", "GH₵". */
export function currencySymbol(currency: string): string {
  const code = isQuoteCurrency(currency.toLowerCase()) ? (currency.toLowerCase() as QuoteCurrency) : FALLBACK_CURRENCY;
  const parts = new Intl.NumberFormat(QUOTE_CURRENCIES[code].locale, {
    style: "currency",
    currency: code.toUpperCase(),
    currencyDisplay: "narrowSymbol",
  }).formatToParts(0);
  return parts.find((part) => part.type === "currency")?.value ?? code.toUpperCase();
}
