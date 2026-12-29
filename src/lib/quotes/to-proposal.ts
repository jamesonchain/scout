import { PAYMENT_TERMS, type PaymentTermsId } from "@/config/quote";
import type { ServiceId } from "@/config/onboarding";
import { DEFAULT_TERMS, DEFAULT_VALID_DAYS, defaultProposalTitle } from "@/lib/proposals/defaults";
import { PROPOSAL_LIMITS, type ProposalFormInput } from "@/lib/proposals/schema";
import { centsToInput } from "@/lib/money";
import { formatCurrency } from "./currency";
import type { PricedQuote } from "./quote";

/**
 * Shares a total across lines in proportion to their amounts, to the minor
 * unit, so the lines always add up to it exactly (largest remainder). Used
 * when the minimum project price lifts the total above the lines.
 */
export function spreadTotal(amounts: number[], total: number): number[] {
  const sum = amounts.reduce((a, b) => a + b, 0);
  if (amounts.length === 0) return [];
  if (sum === 0) return amounts.map((_, i) => Math.floor(total / amounts.length) + (i < total % amounts.length ? 1 : 0));
  const exact = amounts.map((a) => (a * total) / sum);
  const floors = exact.map(Math.floor);
  let left = total - floors.reduce((a, b) => a + b, 0);
  const order = exact.map((value, i) => ({ i, rest: value - floors[i]! })).sort((a, b) => b.rest - a.rest);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i]! += 1;
    left -= 1;
  }
  return floors;
}

/** The payment line a proposal's terms open with, with the amounts written out. */
export function paymentTermsLine(terms: PaymentTermsId, totalCents: number, currency: string): string | null {
  const upfront = PAYMENT_TERMS[terms].upfront;
  if (upfront === null) return null;
  if (upfront >= 1) return `The full amount (${formatCurrency(totalCents, currency)}) is due before work starts.`;
  const first = Math.round(totalCents * upfront);
  const percent = Math.round(upfront * 100);
  return `${percent}% (${formatCurrency(first, currency)}) is due to start, and the rest (${formatCurrency(totalCents - first, currency)}) on launch.`;
}

/** Scout's default terms without their own payment line, which the chosen payment terms replace. */
const TERMS_AFTER_PAYMENT = DEFAULT_TERMS.split("\n").slice(1).join("\n");

/**
 * The proposal a quote becomes, in the form the proposal builder saves:
 * one scope item per line at its price (shared out to the total when the
 * minimum lifted it), the payment terms written out, then Scout's usual
 * terms. Lines with no title or no price are left out.
 */
export function quoteToProposal(input: {
  quote: PricedQuote;
  currency: string;
  businessName: string;
  service: ServiceId | null;
  paymentTerms: PaymentTermsId;
}): ProposalFormInput {
  const kept = input.quote.lines.filter((line) => line.title.trim() && line.amountCents > 0).slice(0, PROPOSAL_LIMITS.items);
  const keptTotal = kept.reduce((sum, line) => sum + line.amountCents, 0);
  const total = input.quote.minimumApplied ? input.quote.totalCents : keptTotal;
  const prices = spreadTotal(
    kept.map((line) => line.amountCents),
    total,
  );
  const payment = paymentTermsLine(input.paymentTerms, total, input.currency);
  return {
    title: defaultProposalTitle(input.businessName, input.service).slice(0, PROPOSAL_LIMITS.title),
    summary: "",
    items: kept.map((line, i) => ({
      title: line.title.trim().slice(0, PROPOSAL_LIMITS.itemTitle),
      description: line.description.trim().slice(0, PROPOSAL_LIMITS.itemDescription),
      price: centsToInput(prices[i]!),
    })),
    timeline: "",
    terms: payment ? `${payment}\n${TERMS_AFTER_PAYMENT}` : TERMS_AFTER_PAYMENT,
    validDays: DEFAULT_VALID_DAYS,
  };
}
