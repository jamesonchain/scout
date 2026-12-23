import { HelpArticle } from "@/components/help/help-article";
import { routes } from "@/config/routes";
import { getHelpArticle } from "@/content/help/articles";
import { pageMetadata } from "@/lib/seo/metadata";

const article = getHelpArticle("cold-email")!;

export const metadata = pageMetadata({
  title: article.title,
  description: article.description,
  path: routes.helpArticle(article.slug),
});

export default function ColdEmailArticle() {
  return (
    <HelpArticle article={article}>
      <p>
        Scout writes your outreach emails, but it never sends them. You send each one yourself, from your own inbox,
        to one business at a time. That keeps you in control and keeps your emails personal, which is what both the
        law and spam filters reward. It also means you are the sender, so the rules below are yours to follow.
      </p>

      <h2 id="everywhere">The rules that apply almost everywhere</h2>
      <ul>
        <li>
          <strong>Be honest about who you are.</strong> Send from your real name and address. Use a subject line
          that matches what the email says.
        </li>
        <li>
          <strong>Give an easy way out.</strong> Every draft Scout writes ends with your name, your business details
          from Settings, Outreach, and a line inviting the reader to reply &ldquo;no thanks&rdquo;. Keep them.
        </li>
        <li>
          <strong>Respect a no straight away.</strong> Add anyone who asks you to stop to your do not contact list
          in Scout and never contact them again, from any address or channel.
        </li>
        <li>
          <strong>Put a postal address in your signature.</strong> A business or PO box address is fine.
        </li>
        <li>
          <strong>Email business addresses only.</strong> Use the address the business publishes on its own
          website or listing, such as <code>info@</code> or <code>hello@</code>. Do not hunt down personal
          addresses.
        </li>
      </ul>

      <h2 id="by-country">What changes by country</h2>
      <h3>United States (CAN-SPAM)</h3>
      <p>
        You may email a business without asking first, as long as the email is truthful, includes your postal
        address and a clear way to opt out, and you honour opt-outs within 10 business days.
      </p>
      <h3>Canada (CASL)</h3>
      <p>
        Canada requires consent. Consent is implied when a business publishes its email address openly, does not
        say it refuses unsolicited email, and your message is relevant to its work. A note about its website fits
        that. Identify yourself, include contact details and an unsubscribe option.
      </p>
      <h3>United Kingdom and the EU (PECR and GDPR)</h3>
      <p>
        In the UK you may email limited companies and other corporate bodies with an opt-out in every message. Sole
        traders and partnerships count as individuals and need consent first. Across the EU the rules vary by
        country; many treat business email like the UK. Under GDPR, tell people where you found their address if
        they ask, and delete their details when asked.
      </p>
      <h3>Australia (Spam Act)</h3>
      <p>
        Consent can be inferred when a business publishes its address and your message relates to its business.
        Identify yourself and include a way to unsubscribe that works for at least 30 days.
      </p>

      <h3>Nigeria (NDPA)</h3>
      <p>
        The Nigeria Data Protection Act 2023 lets people object to direct marketing at any time, and you must stop
        when they do. Contact businesses through the details they publish, say who you are, and keep only what you
        need to follow up.
      </p>

      <h2 id="other-channels">WhatsApp, calls and social messages</h2>
      <p>
        Scout can open a WhatsApp chat, an Instagram page or a Facebook page with your message ready, but you still
        press send yourself. These channels have their own rules. Many countries limit unsolicited marketing calls
        and texts more tightly than email, and WhatsApp may block numbers that message strangers in bulk. Use them
        for a single, relevant message to a number or page the business publishes for customers, and stop as soon as
        they ask.
      </p>

      <h2 id="do-not-contact">Your do not contact list</h2>
      <p>
        Each workspace keeps a do not contact list under Settings, Outreach. Add an email address, a whole domain or
        a phone number. Scout then refuses to write emails for any lead that matches it, so nobody on your team
        reaches out by mistake. When you log a reply as &ldquo;Not interested&rdquo;, you can add the business to the
        list in the same step. Only workspace owners and admins can remove an entry.
      </p>

      <h2 id="deliverability">Staying out of spam folders</h2>
      <ul>
        <li>Send a handful of emails a day, not hundreds. Scout is built for careful, personal outreach.</li>
        <li>Read and edit each draft before you send it. A sentence in your own words goes a long way.</li>
        <li>Stop after the two follow ups. If someone does not reply after three emails, move on.</li>
        <li>Send from a domain you own, with SPF, DKIM and DMARC set up by your email provider.</li>
        <li>Do not attach files. Link to the audit report instead; it is already in every draft.</li>
      </ul>

      <h2 id="not-advice">This is not legal advice</h2>
      <p>
        This page is a plain summary to help you start well. Laws change and details depend on where you and the
        business are. If you are unsure, check with a local adviser before you send.
      </p>
    </HelpArticle>
  );
}
