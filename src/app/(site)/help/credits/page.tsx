import Link from "next/link";
import { HelpArticle } from "@/components/help/help-article";
import { MERCHANT_OF_RECORD, REFUND_WINDOW_DAYS } from "@/config/billing";
import { getPlan } from "@/config/plans";
import { routes } from "@/config/routes";
import { SCAN_CACHE_DAYS } from "@/config/scan";
import { SEARCH_LIMITS } from "@/config/search";
import { getHelpArticle } from "@/content/help/articles";
import { formatNumber } from "@/lib/format";
import { planPriceParts } from "@/lib/pricing";
import { pageMetadata } from "@/lib/seo/metadata";

const article = getHelpArticle("credits")!;

export const metadata = pageMetadata({
  title: article.title,
  description: article.description,
  path: routes.helpArticle(article.slug),
});

export default function CreditsArticle() {
  const trial = getPlan("trial");
  const starter = getPlan("starter");
  const pro = getPlan("pro_monthly");
  const agency = getPlan("agency");
  const topup = getPlan("topup");
  return (
    <HelpArticle article={article}>
      <p>
        Scout charges for leads, not for seats or features. One credit unlocks one lead. Your balance is in the top
        bar of the app; click it to open the billing page.
      </p>

      <h2 id="what-uses">What uses a credit</h2>
      <p>
        The first scan of a lead uses one credit. That unlocks the lead for good: its audit, report, redesign
        preview and outreach drafts.
      </p>
      <p>Everything else is free:</p>
      <ul>
        <li>Searching, up to {formatNumber(SEARCH_LIMITS.perDay)} searches a day</li>
        <li>Scanning a lead again, once it is unlocked</li>
        <li>Creating and sharing reports, and downloading them as PDFs</li>
        <li>Drafting and rewriting emails</li>
        <li>The pipeline and proposals</li>
      </ul>
      <p>
        Scans are kept for {SCAN_CACHE_DAYS} days. If a site was scanned recently, its results arrive straight away,
        but unlocking it as your lead still uses one credit.
      </p>
      <p>
        When you scan several leads at once, Scout checks your balance first. If you do not have enough credits for
        all of them, nothing is charged and you are asked to top up.
      </p>
      <p>
        A lead Scout finds no way to reach (no email, phone, WhatsApp, social page or contact form, after checking its
        listing, website, Google Maps listing and public directories) never uses a credit. If it was already charged, for
        example by a scan before its contacts were checked, the credit comes back on its own.
      </p>

      <h2 id="getting-credits">Where credits come from</h2>
      <ul>
        <li>
          <strong>Free trial:</strong> {formatNumber(trial.credits)} credits when you sign up.
        </li>
        <li>
          <strong>Starter:</strong> {formatNumber(starter.credits)} credits for {planPriceParts(starter).amount}, paid
          once.
        </li>
        <li>
          <strong>Pro:</strong> {formatNumber(pro.credits)} credits every month, on monthly or yearly billing.
        </li>
        <li>
          <strong>Agency:</strong> {formatNumber(agency.credits)} credits for {planPriceParts(agency).amount}, paid
          once, with {agency.seats} seats.
        </li>
        <li>
          <strong>Top up:</strong> {formatNumber(topup.credits)} credits for {planPriceParts(topup).amount}, on any
          plan.
        </li>
      </ul>
      <p>
        Credits arrive as soon as {MERCHANT_OF_RECORD} confirms the payment. See{" "}
        <Link href={routes.pricing}>pricing</Link> for what each plan includes.
      </p>

      <h2 id="expiry">Credits never expire</h2>
      <p>
        Credits from every purchase add up on your workspace and stay there. Pro credits roll over from month to
        month, and if you cancel Pro you keep the credits you already have.
      </p>

      <h2 id="teams">Teams share one balance</h2>
      <p>Credits belong to the workspace, so everyone on an Agency team draws from the same balance.</p>

      <h2 id="refunds">Refunds</h2>
      <p>
        You can ask for a refund within {REFUND_WINDOW_DAYS} days of a purchase. A refund takes back the credits from
        that purchase. If you have already used some of them, the refund is reduced to match, and your balance never
        goes below zero. The <Link href={routes.refundPolicy}>refund policy</Link> has the details.
      </p>
    </HelpArticle>
  );
}
