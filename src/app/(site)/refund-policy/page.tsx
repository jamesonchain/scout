import Link from "next/link";
import { LegalPage } from "@/components/legal/legal-page";
import { MERCHANT_OF_RECORD, REFUND_WINDOW_DAYS } from "@/config/billing";
import { getPlan } from "@/config/plans";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { formatNumber } from "@/lib/format";
import { planPriceParts } from "@/lib/pricing";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Refund policy",
  description:
    `How refunds work at Scout: 14 days on one time credit plans and Pro payments, credits from a refunded purchase are removed, and ${MERCHANT_OF_RECORD} processes every refund.`,
  path: routes.refundPolicy,
});

export default function RefundPolicyPage() {
  const starter = getPlan("starter");
  const example = { used: 40, total: starter.credits };
  const share = Math.round(((example.total - example.used) / example.total) * 100);

  return (
    <LegalPage
      title="Refund policy"
      path={routes.refundPolicy}
      updated="2026-12-23"
      summary={`Ask within ${REFUND_WINDOW_DAYS} days of a payment and we refund the leads you have not used. Refunded credits are removed from your workspace. Pro can be canceled at any time and stays active until the end of the period you paid for.`}
    >
      <h2>Who processes refunds</h2>
      <p>
        Scout sells through {MERCHANT_OF_RECORD}, our merchant of record. {MERCHANT_OF_RECORD} runs the checkout, charges your card, handles sales
        tax and VAT, and sends your receipts. Every refund is issued through {MERCHANT_OF_RECORD} to the card or account you paid with.
        Depending on your bank, it can take 5 to 10 business days to appear.
      </p>

      <h2>One time plans: Starter, Agency and top ups</h2>
      <p>
        Starter ({planPriceParts(starter).amount} for {formatNumber(starter.credits)} leads), Agency (
        {planPriceParts(getPlan("agency")).amount} for {formatNumber(getPlan("agency").credits)} leads) and top ups (
        {planPriceParts(getPlan("topup")).amount} for {formatNumber(getPlan("topup").credits)} leads) are paid once.
        Within {REFUND_WINDOW_DAYS} days of buying one:
      </p>
      <ul>
        <li>If you have not used any of its leads, we refund it in full.</li>
        <li>
          If you have used some, we refund the unused share. For example, if you used {example.used} of{" "}
          {example.total} Starter leads, we refund {share}% of the price.
        </li>
      </ul>
      <p>
        A lead counts as used once you have scanned it. Credits from all your purchases share one balance, so we compare
        the credits left on your workspace with the credits the purchase gave you.
      </p>

      <h2>Pro subscriptions</h2>
      <p>
        Pro renews monthly or yearly until you cancel. Cancel any time from <strong>Settings, Billing, Manage
        subscription</strong>. You keep Pro, its white label and its proposals until the end of the period you already
        paid for, and you are not charged again. Credits you already received stay yours.
      </p>
      <p>
        Within {REFUND_WINDOW_DAYS} days of a Pro payment, we refund the unused share of the leads that payment gave
        you, on the same basis as the one time plans. A full refund ends Pro straight away. We do not refund earlier
        periods or the rest of a period after the {REFUND_WINDOW_DAYS} days.
      </p>

      <h2>What happens to your credits</h2>
      <p>
        When a payment is refunded, Scout removes the matching share of the credits it gave you. A full refund removes
        all of them, a refund of 60% removes 60%. Your balance never goes below zero: leads you already scanned stay
        scanned, and their reports keep working. If the refunded purchase was your plan, its features (such as white
        label or extra seats) end when the refund goes through.
      </p>

      <h2>The free trial</h2>
      <p>The free trial is free. Nothing is charged, so there is nothing to refund.</p>

      <h2>Chargebacks</h2>
      <p>
        Please write to us before disputing a payment with your bank; we answer quickly and a refund is faster for
        everyone. If a payment is charged back, Scout treats it like a refund: the credits from that payment are removed,
        and if the dispute is lost the plan it bought ends.
      </p>

      <h2>Your legal rights</h2>
      <p>
        This policy adds to, and never takes away from, rights you have under the consumer law where you live, including
        any right to cancel a purchase in the EU or UK.
      </p>

      <h2>How to ask for a refund</h2>
      <p>
        Email <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a> from the address on your
        account, with the order number from your receipt. You can find every receipt and invoice on your billing page.
        See <Link href={routes.pricing}>pricing</Link> for what each plan includes.
      </p>
    </LegalPage>
  );
}
