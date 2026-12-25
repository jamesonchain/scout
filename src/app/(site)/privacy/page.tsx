import { LegalPage } from "@/components/legal/legal-page";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { pageMetadata } from "@/lib/seo/metadata";
import { MERCHANT_OF_RECORD } from "@/config/billing";

export const metadata = pageMetadata({
  title: "Privacy policy",
  description:
    `What Scout collects, why, who processes it (${MERCHANT_OF_RECORD} for payments, Neon in the US for data, Google for sign in and site speed), how long we keep it and how to delete it.`,
  path: routes.privacy,
});

const PROCESSORS: { name: string; purpose: string }[] = [
  { name: "Netlify", purpose: "Hosts the app. Our servers run in Ohio, United States." },
  { name: "Neon", purpose: "Our Postgres database, in Ohio, United States." },
  { name: "Cloudflare", purpose: "Stores screenshots and generated images." },
  { name: MERCHANT_OF_RECORD, purpose: "Merchant of record: checkout, payments, tax, receipts and invoices." },
  { name: "Resend", purpose: "Sends sign in links, report and proposal notifications and reminders." },
  { name: "Google", purpose: "Google sign in; PageSpeed Insights, which measures site speed; and, only when AI writing is on, the Gemini API." },
  { name: "Context.dev", purpose: "Finds businesses and fetches the public websites Scout audits." },
  { name: "OpenStreetMap", purpose: "Public map data used to find businesses that list a website." },
  { name: "Inngest", purpose: "Runs searches, scans and reminders in the background." },
  { name: "PostHog", purpose: "Product analytics, so we know which features are used." },
  { name: "Sentry", purpose: "Error reports, so we can fix what breaks." },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      path={routes.privacy}
      updated="2026-12-24"
      summary={`We collect what we need to run Scout: your account, your workspace and your billing records. ${MERCHANT_OF_RECORD} handles your card, we never see it. We audit public business websites, never private data. We do not sell data, and you can ask us to delete yours at any time.`}
    >
      <h2>Who we are</h2>
      <p>
        {siteConfig.name} is a web app for freelancers and agencies who find, audit and pitch local businesses. This
        policy explains what we collect when you use the app and the website, and what we do with it. Write to{" "}
        <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a> with any privacy question or
        request.
      </p>

      <h2>What we collect about you</h2>
      <ul>
        <li>
          <strong>Account:</strong> your name and email. If you sign in with Google, we also receive your Google profile
          photo.
        </li>
        <li>
          <strong>Workspace:</strong> what you create in Scout: searches, leads, notes, pipeline deals, reports,
          proposals, email drafts, saved views, team invites, and the branding you add (logo, color, photo, booking
          link).
        </li>
        <li>
          <strong>Billing:</strong> your plan, order numbers, amounts, refund and dispute status, and your customer id at
          {MERCHANT_OF_RECORD}. {MERCHANT_OF_RECORD} collects your payment details; we never receive card numbers.
        </li>
        <li>
          <strong>Usage:</strong> pages and features you use, collected with PostHog, and error reports collected with
          Sentry. Analytics requests go through our own domain.
        </li>
      </ul>

      <h2>What we collect about businesses</h2>
      <p>
        Scout finds businesses from public sources (business listings and OpenStreetMap) and audits their public
        websites: it takes screenshots, reads the page, measures speed, and notes the brand colors, logo, social links
        and any contact details the business publishes. This is information a business has made public about itself.
        If you run a business and want it removed from Scout, email us and we will delete it and stop scanning your
        site.
      </p>

      <h2>People who open a report or proposal</h2>
      <p>
        When someone opens a report shared by a Scout user, we count the view and the time, and email the user who
        shared it. We do not record the viewer&apos;s IP address or identity. When someone accepts a proposal, we store
        the name and email they type, so the user who sent it knows who accepted.
      </p>

      <h2>Why we use it</h2>
      <ul>
        <li>To provide the service you signed up for: run searches and scans, build reports, draft emails, track deals.</li>
        <li>To take payments and keep the financial records the law requires.</li>
        <li>To send the emails the app needs: sign in links, notifications you turn on, and reminders you set.</li>
        <li>To keep Scout secure, prevent abuse, and fix and improve it.</li>
      </ul>
      <p>
        Where the GDPR or UK GDPR applies, we rely on our contract with you, our legal obligations, and our legitimate
        interest in running and improving a secure service and in auditing public business websites.
      </p>

      <h2>AI</h2>
      <p>
        Scout fills its email templates and redesign copy on its own servers, without AI. AI writing is currently off. If we
        turn it on, Scout would send the relevant lead details (business name, the text of its public website and the
        issues found) to Google&apos;s Gemini API, never your account details, and we would update this policy first.
      </p>

      <h2>Who processes data for us</h2>
      <p>We use these services to run Scout. Each receives only what it needs for its job.</p>
      <ul>
        {PROCESSORS.map((processor) => (
          <li key={processor.name}>
            <strong>{processor.name}:</strong> {processor.purpose}
          </li>
        ))}
      </ul>
      <p>
        Scout&rsquo;s servers and database are in the United States, and some of these companies are based there too. Where data leaves the UK or EU, it is protected by the
        safeguards the law requires, such as standard contractual clauses. We do not sell personal data, and we do not
        share it for advertising.
      </p>

      <h2>Cookies and local storage</h2>
      <ul>
        <li>A session cookie keeps you signed in. Scout cannot work without it.</li>
        <li>A cookie remembers whether your sidebar is open, and your browser stores your light or dark theme choice.</li>
        <li>PostHog stores an anonymous id in your browser to count visits and feature use.</li>
      </ul>

      <h2>How long we keep it</h2>
      <ul>
        <li>Your account and workspace data: while your account is open.</li>
        <li>Website scans: reused for 14 days, then a new visit scans the site again.</li>
        <li>Billing records: as long as tax and accounting law requires, even after you close your account.</li>
        <li>After you ask us to delete your account, we delete its data within 30 days, apart from those billing records.</li>
      </ul>

      <h2>Your rights</h2>
      <p>
        You can ask to see, correct, export or delete your personal data, or object to how we use it. You can export
        the leads in your pipeline as CSV from the app. Email{" "}
        <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a> and we will answer within 30 days.
        You can also complain to your local data protection authority.
      </p>

      <h2>Changes</h2>
      <p>
        If we change this policy in a way that matters, we will tell you by email or in the app before the change
        applies. The date at the top shows the latest version.
      </p>
    </LegalPage>
  );
}
