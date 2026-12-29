import { z } from "zod";
import { PAYMENT_TERMS, type PaymentTermsId } from "@/config/quote";
import { MAX_MONEY_CENTS, parseMoneyInput } from "@/lib/money";
import { PROPOSAL_LIMITS } from "@/lib/proposals/schema";
import { QUOTE_CURRENCY_CODES, type QuoteCurrency } from "./currency";

/** Most hours one line can hold: a quarter's full time work. */
export const MAX_LINE_HOURS = 500;

const hours = z.coerce
  .number({ message: "Enter hours as a number, like 4 or 2.5." })
  .min(0, "Hours can't be negative.")
  .max(MAX_LINE_HOURS, `Keep a line under ${MAX_LINE_HOURS} hours.`);

const cents = z.number().int().min(0).max(MAX_MONEY_CENTS);

/** A price field as typed: blank means none. */
const optionalMoney = (label: string) =>
  z.string().transform((value, ctx) => {
    if (!value.trim()) return null;
    const parsed = parseMoneyInput(value);
    if (parsed === null) {
      ctx.addIssue({ code: "custom", message: `${label} must be an amount like 50 or 1,250.` });
      return z.NEVER;
    }
    return parsed;
  });

/** The hourly rate, currency and minimum on the sender profile form. */
export const senderPricingSchema = z.object({
  hourlyRate: optionalMoney("Hourly rate"),
  currency: z.enum(QUOTE_CURRENCY_CODES as [QuoteCurrency, ...QuoteCurrency[]], { message: "Pick a currency." }),
  minimumPrice: optionalMoney("Minimum project price"),
});
export type SenderPricingInput = z.output<typeof senderPricingSchema>;

const lineTitle = z.string().trim().min(1, "Name this item.").max(PROPOSAL_LIMITS.itemTitle, "Keep the item name shorter.");
const lineDescription = z.string().trim().max(PROPOSAL_LIMITS.itemDescription, "Keep the description under 400 characters.");

/** A line item saved to reuse. */
export const quoteServiceSchema = z.object({
  title: lineTitle,
  description: lineDescription,
  hours,
  priceCents: cents.nullable(),
});
export type QuoteServiceInput = z.output<typeof quoteServiceSchema>;

/** What the quote builder sends to become a proposal. */
export const quoteToProposalSchema = z.object({
  lines: z
    .array(z.object({ id: z.string().max(80), title: lineTitle, description: lineDescription, hours, priceCents: cents.nullable() }))
    .min(1, "Add at least one item.")
    .max(PROPOSAL_LIMITS.items, "Use 20 items or fewer."),
  rateCents: cents,
  minimumCents: cents.nullable(),
  currency: z.enum(QUOTE_CURRENCY_CODES as [QuoteCurrency, ...QuoteCurrency[]]),
  paymentTerms: z.enum(Object.keys(PAYMENT_TERMS) as [PaymentTermsId, ...PaymentTermsId[]]),
});
export type QuoteToProposalInput = z.input<typeof quoteToProposalSchema>;
export type QuoteToProposalData = z.output<typeof quoteToProposalSchema>;
