import Link from "next/link";
import { LegalPage } from "@/components/legal/legal-page";
import { MERCHANT_OF_RECORD, REFUND_WINDOW_DAYS } from "@/config/billing";
import { LEAD_EXPORT_DAILY_LIMIT } from "@/config/plans";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Terms of service",
  description:
    `The terms for using Scout: accounts, credits and plans, Pro subscriptions, ${MERCHANT_OF_RECORD} as merchant of record, sending your own outreach, and our responsibilities.`,
  path: routes.terms,
});

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      path={routes.terms}
      updated="2026-12-24"
      summary={`Use Scout to find, audit and pitch businesses honestly. You send your own emails and follow the law where you and they are. Credits are paid for up front and never expire; Pro renews until you cancel. ${MERCHANT_OF_RECORD} processes payments. Scout's scores are automated estimates, not guarantees.`}
    >
      <h2>1. Agreement</h2>
      <p>
        These terms are an agreement between you and {siteConfig.name} for the use of the {siteConfig.name} web
        application and website (the service). By creating an account you accept them. If you use Scout for a company,
        you accept them for that company and confirm you may do so.
      </p>

      <h2>2. Your account and workspace</h2>
      <ul>
        <li>You sign in with a magic link sent to your email, or with Google. Keep access to that email secure.</li>
        <li>
          Every account has a workspace that holds its searches, leads, reports, pipeline and proposals. People you
          invite to your workspace can see and change its contents. You are responsible for what happens in your
          workspace.
        </li>
        <li>You must be at least 18 and give accurate details.</li>
      </ul>

      <h2>3. Credits and plans</h2>
      <ul>
        <li>
          Scout runs on credits. Searching is free within fair daily limits. The first scan of a business uses one
          credit; rescans, reports and email drafts for it do not.
        </li>
        <li>
          Starter, Agency and top ups are one time purchases. Their credits are added to your workspace when the payment
          clears.
        </li>
        <li>
          Pro is a subscription billed monthly or yearly. It renews automatically until you cancel, and grants its
          monthly leads each month, including on the yearly plan.
        </li>
        <li>
          Credits do not expire while your account is open. They have no cash value and cannot be sold or moved to
          another workspace.
        </li>
        <li>
          Your plan is the best of your active Pro subscription and the one time plans you have bought and not had
          refunded. It decides features such as white label, proposals and seats.
        </li>
        <li>Prices are shown on the <Link href={routes.pricing}>pricing page</Link>. We may change them for future purchases and renewals, with notice for renewals.</li>
      </ul>

      <h2>4. Payments</h2>
      <p>
        {MERCHANT_OF_RECORD} is our merchant of record. When you buy, you buy from {MERCHANT_OF_RECORD}, which charges you, collects any sales tax or
        VAT, and issues receipts and invoices; {MERCHANT_OF_RECORD}&apos;s own terms apply to the checkout. We never receive your card
        details. You can manage or cancel Pro from your billing page.
      </p>

      <h2>5. Refunds</h2>
      <p>
        You can ask for a refund within {REFUND_WINDOW_DAYS} days of a payment, as set out in our{" "}
        <Link href={routes.refundPolicy}>refund policy</Link>. When a payment is refunded or charged back, the credits it
        gave you are removed from your workspace, and any plan it bought ends.
      </p>

      <h2>6. Outreach is yours</h2>
      <p>
        Scout drafts emails, but it never sends them to businesses. You send each message yourself, from your own email
        account. That makes you the sender, so:
      </p>
      <ul>
        <li>
          You follow the law that applies to your messages, such as CAN-SPAM in the United States, PECR and UK GDPR in
          the UK, and GDPR in the EU. Our <Link href={routes.helpArticle("cold-email")}>cold email guide</Link> is a
          starting point, not legal advice.
        </li>
        <li>You identify yourself honestly, stop contacting anyone who asks, and do not send bulk or automated mail with Scout&apos;s content.</li>
        <li>You review every message before sending. Templates are filled in automatically and can contain mistakes.</li>
      </ul>

      <h2>7. Acceptable use</h2>
      <p>Do not use Scout to:</p>
      <ul>
        <li>harass, threaten or mislead anyone, or pretend to be someone you are not;</li>
        <li>send spam or build mailing lists for bulk sending;</li>
        <li>attack, overload or scan websites beyond the normal audits Scout runs;</li>
        <li>resell, copy or reverse engineer the service, or get around credits, limits or plan features;</li>
        <li>break the law or the rights of others.</li>
      </ul>
      <p>
        The <Link href={routes.acceptableUse}>acceptable use policy</Link> sets out these rules in full. We may suspend
        accounts that break them. Where we can, we will tell you why first.
      </p>

      <h2>8. Data about businesses</h2>
      <p>
        Scout finds businesses from public sources and audits their public websites. Scores, issues and redesign
        previews are automated estimates made at the time of the scan. They can be wrong, and websites change. Present
        them to prospects as an outside view, not as a guarantee or a statement of fact about their business. Names,
        logos and trademarks of the businesses you audit belong to them.
      </p>

      <h2>9. Your content</h2>
      <p>
        Your notes, proposals, branding and other content belong to you. You give us permission to store and process
        them only to run the service for you. You can export the leads in your pipeline as CSV, up to {LEAD_EXPORT_DAILY_LIMIT} rows a day. Reports and proposals you
        share can be opened by anyone with their link; write to us to take a link down.
      </p>

      <h2>10. Availability and changes</h2>
      <p>
        We work to keep Scout fast and available, but we do not promise it will be uninterrupted or error free. We may
        change or remove features. If we change these terms in a way that matters, we will tell you by email or in the
        app before the change applies.
      </p>

      <h2>11. Ending your account</h2>
      <p>
        You can stop using Scout at any time and ask us to delete your account. Unused credits are not refunded when you
        close an account, except as set out in the refund policy. We may close accounts that seriously or repeatedly
        break these terms.
      </p>

      <h2>12. Liability</h2>
      <p>
        The service is provided as it is. To the extent the law allows, we are not liable for lost profits, lost
        business or indirect damages, and our total liability for any claim is limited to what you paid us in the 12
        months before it. Nothing in these terms limits liability that cannot be limited by law.
      </p>

      <h2>13. Contact</h2>
      <p>
        Questions about these terms go to <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a>.
      </p>
    </LegalPage>
  );
}
