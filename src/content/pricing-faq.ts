import { MERCHANT_OF_RECORD, REFUND_WINDOW_DAYS } from "@/config/billing";
import { getPlan } from "@/config/plans";
import { SEARCH_LIMITS } from "@/config/search";
import { formatNumber } from "@/lib/format";
import { planPriceParts } from "@/lib/pricing";

export type FaqItem = { question: string; answer: string };

const trial = getPlan("trial");
const pro = getPlan("pro_monthly");
const agency = getPlan("agency");
const topup = getPlan("topup");

/** Pricing questions. Every answer describes how billing works in the code today. */
export const PRICING_FAQ: readonly FaqItem[] = [
  {
    question: "What counts as a lead?",
    answer:
      "A lead is a business you unlock. The first scan of a business uses one credit, as does the first pitch for a business with no website. Its contact details, rescans, report and later drafts are free. A lead Scout can't find any way to reach costs nothing, and its credit comes back if it was spent. Searching is free too, up to " +
      `${SEARCH_LIMITS.perDay} searches a day.`,
  },
  {
    question: "Do credits expire?",
    answer:
      "No. Credits from every purchase add up and stay on your workspace. Pro's monthly leads roll over, and if you cancel Pro you keep the credits you already received.",
  },
  {
    question: "Are Starter and Agency subscriptions?",
    answer:
      "No. Starter and Agency are paid once. You get their leads straight away and are never charged again. Only Pro renews, monthly or yearly.",
  },
  {
    question: "How does Pro yearly work?",
    answer: `You pay ${planPriceParts(getPlan("pro_yearly")).amount} once a year and get ${formatNumber(pro.credits)} leads every month, on the same day of the month you paid. Paying monthly costs ${planPriceParts(pro).amount} a month.`,
  },
  {
    question: "What does the free trial include?",
    answer: `${formatNumber(trial.credits)} leads with full audits, reports, redesign previews and outreach drafts. No card is needed. Reports made on the trial carry a small Scout watermark.`,
  },
  {
    question: "What is white label?",
    answer:
      "On Pro and Agency your reports and proposals show your own logo and color instead of Scout's, and the Scout link is removed. Turn it on in Settings, Branding.",
  },
  {
    question: "Can my team use one account?",
    answer: `Agency includes ${agency.seats} seats, so you and two teammates share one workspace, its leads and its pipeline. The other plans have one seat.`,
  },
  {
    question: "Who processes payments?",
    answer:
      `${MERCHANT_OF_RECORD}, our merchant of record. ${MERCHANT_OF_RECORD} handles the checkout, sales tax and VAT, and sends your receipts and invoices. Scout never sees your card details.`,
  },
  {
    question: "What if I run out of leads?",
    answer: `Buy a top up: ${formatNumber(topup.credits)} more leads for ${planPriceParts(topup).amount}, on any plan, any time.`,
  },
  {
    question: "Can I get a refund?",
    answer:
      `Yes, within ${REFUND_WINDOW_DAYS} days of a purchase. Refunds take back the credits from that purchase, so a refund for leads you have already used is reduced to match. The refund policy has the details.`,
  },
];
