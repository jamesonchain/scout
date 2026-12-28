import Link from "next/link";
import { MERCHANT_OF_RECORD, REFUND_WINDOW_DAYS } from "@/config/billing";
import { LAUNCH_OFFER, type LaunchOfferView } from "@/config/launch-offer";
import { getPlan, LEAD_EXPORT_DAILY_LIMIT } from "@/config/plans";
import { routes } from "@/config/routes";
import { formatMoney } from "@/lib/format";

const linkClass = "font-medium text-foreground underline underline-offset-4";

/** Why Starter is $19 for now. Shown only while the launch price applies at checkout. */
export function LaunchOfferNote({ offer }: { offer: LaunchOfferView }) {
  const starter = getPlan("starter");
  const launch = formatMoney(offer.priceCents);
  const list = formatMoney(starter.priceCents);
  return (
    <section aria-labelledby="launch-offer-heading" className="flex flex-col gap-3 rounded-[10px] border bg-card p-6" data-testid="launch-offer-note">
      <h2 id="launch-offer-heading" className="text-lg font-semibold tracking-tight">
        Why {launch} until 20 January?
      </h2>
      <div className="flex flex-col gap-2 text-sm text-muted-foreground">
        <p>
          Scout is entered in {LAUNCH_OFFER.contest}, a contest for new products that ends on 20 January 2027. Until then,
          Starter costs {launch} instead of {list}: the same {starter.credits} leads, paid once, no subscription.
        </p>
        <p>
          The launch price ends at 23:59 Lagos time on 20 January 2027, and Starter goes back to {list}. Leads you buy
          at {launch} never expire.
        </p>
      </div>
    </section>
  );
}

/** How refunds and credits really work, in short, matching the refund policy and the credit rules in the app. */
export function RefundsAndFairUse() {
  return (
    <section aria-labelledby="refunds-heading" className="flex flex-col gap-4">
      <h2 id="refunds-heading" className="text-2xl font-semibold tracking-tight">
        Refunds and fair use
      </h2>
      <div className="grid gap-6 text-sm text-muted-foreground sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h3 className="font-medium text-foreground">Refunds</h3>
          <ul className="flex list-disc flex-col gap-1.5 pl-5">
            <li>
              Ask within {REFUND_WINDOW_DAYS} days of a payment. If you have not used any of its leads, we refund it in
              full; if you have used some, we refund the unused share of what you paid.
            </li>
            <li>A lead counts as used once you have scanned it. Credits from a refunded payment are removed.</li>
            <li>Pro can be canceled any time and stays active until the end of the period you paid for.</li>
            <li>{MERCHANT_OF_RECORD}, our merchant of record, processes every payment and refund.</li>
          </ul>
          <p>
            Full details in the{" "}
            <Link href={routes.refundPolicy} className={linkClass}>
              refund policy
            </Link>
            .
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="font-medium text-foreground">Fair use</h3>
          <ul className="flex list-disc flex-col gap-1.5 pl-5">
            <li>
              One credit opens one lead, the first time you scan it or write its pitch. Searching, rescans, contacts,
              reports, templates and follow ups are free.
            </li>
            <li>Leads Scout finds no way to reach, and branches of big chains, never use a credit.</li>
            <li>
              Exports include only leads in your own pipeline, up to {LEAD_EXPORT_DAILY_LIMIT} a day. Search results
              can&apos;t be exported in bulk.
            </li>
            <li>
              Scout never sends messages for you. No spam or bulk messaging: follow anti spam laws and honor every opt
              out.
            </li>
          </ul>
          <p>
            See the{" "}
            <Link href={routes.acceptableUse} className={linkClass}>
              acceptable use policy
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
