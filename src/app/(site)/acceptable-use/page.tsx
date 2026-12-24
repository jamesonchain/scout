import Link from "next/link";
import { LegalPage } from "@/components/legal/legal-page";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Acceptable use policy",
  description:
    "How Scout may be used: personal, one to one outreach to businesses, no spam or bulk messaging, anti spam laws such as CAN-SPAM, GDPR and PECR, and every opt out honored.",
  path: routes.acceptableUse,
});

export default function AcceptableUsePage() {
  return (
    <LegalPage
      title="Acceptable use policy"
      path={routes.acceptableUse}
      updated="2026-12-24"
      summary="Scout is for reaching out to businesses one at a time, with a message you wrote or checked yourself. No spam, no bulk or automated messaging. Follow the anti spam law where you and the business are, and stop contacting anyone who asks, the first time they ask."
    >
      <h2>Who this applies to</h2>
      <p>
        This policy is part of our <Link href={routes.terms}>terms of service</Link>. It applies to everyone in a Scout
        workspace and to everything sent using what Scout finds or drafts: emails, WhatsApp and text messages, calls and
        social media messages.
      </p>

      <h2>What Scout is for</h2>
      <p>
        Scout helps you find businesses whose website could be better, audit it, and show them what you found. Scout
        never sends messages for you. You send each one yourself, from your own email, phone or account, so you are the
        sender and you are responsible for it. Good use looks like this:
      </p>
      <ul>
        <li>one message to one business, about that business and its website;</li>
        <li>an honest name, studio and way to reach you in every message;</li>
        <li>a follow up or two, then stopping if there is no reply.</li>
      </ul>

      <h2>Not allowed</h2>
      <ul>
        <li>Spam: unsolicited messages sent in bulk, or the same message sent to many businesses at once.</li>
        <li>
          Bulk or automated messaging: mail merge tools, sequences that send without you, bots, or importing Scout
          contacts into a bulk sending service.
        </li>
        <li>Building, selling or sharing mailing lists from Scout data.</li>
        <li>Misleading subject lines, fake replies (&quot;Re:&quot;), or pretending to be a customer or someone you are not.</li>
        <li>Contacting people at home or on personal accounts. Scout shows business contact details only; use them for that.</li>
        <li>Harassing anyone, or contacting a business again after it asked you to stop.</li>
        <li>Getting around credits, export limits or rate limits, or scanning websites beyond Scout&apos;s normal audits.</li>
      </ul>

      <h2>Follow the anti spam law</h2>
      <p>
        The rules depend on where you and the business are. A short summary, not legal advice; our{" "}
        <Link href={routes.helpArticle("cold-email")}>cold email guide</Link> has more.
      </p>
      <ul>
        <li>
          <strong>United States, CAN-SPAM.</strong> No false or misleading headers or subject lines. Include your
          physical postal address and a clear way to opt out, and honor opt outs within 10 business days.
        </li>
        <li>
          <strong>United Kingdom, PECR and UK GDPR.</strong> You may email limited companies about your services if you
          say who you are and offer an opt out. Sole traders and partnerships count as individuals: email them only with
          their consent.
        </li>
        <li>
          <strong>European Union, GDPR and national rules.</strong> A named contact&apos;s email is personal data. You
          need a lawful basis, such as legitimate interest, must say where you found their details if asked, and must
          stop when they object. Some countries, such as Germany, require consent before any marketing email, including
          to businesses.
        </li>
        <li>Everywhere else: check the local rules before you send, and follow the stricter rule when in doubt.</li>
      </ul>

      <h2>Honor every opt out</h2>
      <p>
        Every Scout template ends with an opt out line. When a business replies &quot;stop&quot;, unsubscribe, or asks
        not to be contacted in any words, stop straight away on every channel, and add them to your workspace&apos;s
        Do not contact list so no one on your team reaches them again. Never ask them to confirm, and never pass their
        details on.
      </p>

      <h2>What happens if this policy is broken</h2>
      <p>
        We may remove access to contacts or exports, suspend a workspace, or close an account, and we do not refund
        credits used against this policy. Where we can, we will tell you why first. To report misuse of Scout, email{" "}
        <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a>.
      </p>
    </LegalPage>
  );
}
