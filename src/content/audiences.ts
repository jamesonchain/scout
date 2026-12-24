import { getPlan, LEAD_EXPORT_DAILY_LIMIT } from "@/config/plans";
import type { FaqItem } from "@/content/pricing-faq";
import type { Feature } from "@/content/features";

export const AUDIENCE_IDS = ["web-designers", "seo-freelancers", "agencies"] as const;
export type AudienceId = (typeof AUDIENCE_IDS)[number];

export type Audience = {
  id: AudienceId;
  /** Short name, as in the footer: "Web designers". */
  label: string;
  /** The same name mid-sentence: "web designers", "SEO freelancers". */
  inSentence: string;
  metaTitle: string;
  metaDescription: string;
  title: string;
  description: string;
  /** What the work is like today, without Scout. */
  problems: readonly { title: string; body: string }[];
  /** The main features to show, in order. */
  featureIds: readonly Feature["id"][];
  /** Concrete things Scout checks or does that matter to this audience. */
  checks: { title: string; items: readonly string[] };
  faq: readonly FaqItem[];
};

const agency = getPlan("agency");

/** Pages for each kind of customer. Every claim is something the app does today. */
export const AUDIENCES: readonly Audience[] = [
  {
    id: "web-designers",
    label: "Web designers",
    inSentence: "web designers",
    metaTitle: "Scout for web designers: find businesses that need a new website",
    metaDescription:
      "Find local businesses with dated, slow or broken websites, show them a redesign of their own homepage, and pitch with a report in their brand colors.",
    title: "Show a business its new website before you pitch it",
    description:
      "Scout finds local sites that look dated or lose customers, then draws a modern homepage with the business's own logo, colors and services. Your pitch starts with proof, not promises.",
    problems: [
      {
        title: "Finding prospects takes hours",
        body: "Scrolling maps and opening sites one by one to spot the weak ones eats the time you would rather spend designing.",
      },
      {
        title: "“Your site looks old” is not a pitch",
        body: "Owners rarely act on opinions. They act when they see what is wrong and what it could look like.",
      },
      {
        title: "Mockups for cold leads do not pay",
        body: "A custom mockup for every prospect is too much unpaid work when most will never reply.",
      },
    ],
    featureIds: ["find", "report", "pitch"],
    checks: {
      title: "Signs of a dated site that Scout flags",
      items: [
        "Table layouts, Flash and code written for Internet Explorer",
        "Old jQuery versions and outdated HTML standards",
        "A copyright year in the footer that stopped changing",
        "Layouts that are not built for phones, with tiny text and buttons",
        "No booking, contact form or tap to call",
        "No reviews or testimonials on the page",
      ],
    },
    faq: [
      {
        question: "What is in the redesign preview?",
        answer:
          "A modern hero and services section drawn with the business's logo, brand colors, name, niche and city. It sits next to their real homepage on a before and after slider.",
      },
      {
        question: "Can I put my own name on the report?",
        answer:
          "Yes. Every report ends with your name, photo and booking link. On Pro and Agency you can also replace Scout's logo with your own.",
      },
      {
        question: "Does Scout build the website?",
        answer:
          "No. Scout finds the lead, makes the case and drafts the pitch. The design and build are yours to sell.",
      },
    ],
  },
  {
    id: "seo-freelancers",
    label: "SEO freelancers",
    inSentence: "SEO freelancers",
    metaTitle: "Scout for SEO freelancers: local SEO prospects with audits ready",
    metaDescription:
      "Find local businesses with missing titles, no search description, slow pages and broken links. Send each one a plain English audit and a drafted pitch.",
    title: "Local SEO prospects, each with an audit already done",
    description:
      "Scout runs Google PageSpeed and on-page checks on every local site it finds, scores the opportunity, and writes the findings in words a business owner understands.",
    problems: [
      {
        title: "Audits before the sale are unpaid",
        body: "Running a crawl and writing it up for every prospect costs hours before anyone agrees to pay.",
      },
      {
        title: "Owners do not read SEO jargon",
        body: "Core Web Vitals and meta tags mean nothing to a dentist. They need to know what it costs them.",
      },
      {
        title: "Generic outreach gets ignored",
        body: "Emails that do not mention the business's own site look like spam and get deleted.",
      },
    ],
    featureIds: ["find", "audit", "pitch"],
    checks: {
      title: "Search and speed issues Scout finds",
      items: [
        "Pages hidden from Google or returning an error",
        "Missing, vague or cut-off page titles",
        "No search description, no main heading or several of them",
        "No business details marked up for Google",
        "Slow loading on phones and desktop, from Google PageSpeed",
        "Broken links and pages without a secure connection",
      ],
    },
    faq: [
      {
        question: "Where do the speed numbers come from?",
        answer:
          "Google PageSpeed Insights, run on both mobile and desktop for every scan. Scout turns the results into plain English issues with a fix for each.",
      },
      {
        question: "Is this a full technical SEO crawl?",
        answer:
          "No. Scout checks the homepage and its links, which is what a prospect needs to see to start a conversation. Do the deep audit once they hire you.",
      },
      {
        question: "Can I export the leads?",
        answer: `Yes, on Starter and above. Add the leads you are working to your pipeline, then export them as a CSV for HubSpot, Pipedrive or Google Sheets, up to ${LEAD_EXPORT_DAILY_LIMIT} rows a day.`,
      },
    ],
  },
  {
    id: "agencies",
    label: "Agencies",
    inSentence: "agencies",
    metaTitle: "Scout for agencies: a shared lead pipeline with white label reports",
    metaDescription: `Find, audit and pitch local businesses as a team. Agency includes ${agency.seats} seats, ${agency.credits.toLocaleString("en-US")} leads, white label reports and proposals, paid once.`,
    title: "Fill your agency's pipeline with local clients",
    description: `One workspace for your team to find local businesses, send white label reports, and move deals from first email to signed proposal. Agency includes ${agency.seats} seats and is paid once.`,
    problems: [
      {
        title: "Prospecting lives in spreadsheets",
        body: "Leads, notes and follow ups spread across sheets and inboxes, and nobody knows who emailed whom.",
      },
      {
        title: "Reports carry someone else's brand",
        body: "Audit tools stamp their own logo on the report you send, which is not the impression you want.",
      },
      {
        title: "Proposals take too long",
        body: "Writing a proposal from scratch for each small client slows the close.",
      },
    ],
    featureIds: ["find", "report", "close"],
    checks: {
      title: "Built for a small team",
      items: [
        `${agency.seats} seats sharing one workspace, its leads and its pipeline`,
        "Invite teammates by email, with seats held until they join",
        "Reports and proposals in your logo and color, with the Scout link removed",
        "A seven stage pipeline with deal values and next steps",
        "Proposals with scope, price, timeline and terms, accepted online",
        "Revenue won adds up on the overview",
      ],
    },
    faq: [
      {
        question: "Is Agency a subscription?",
        answer: `No. Agency is paid once and includes ${agency.credits.toLocaleString("en-US")} leads that never expire. Buy top ups when you need more.`,
      },
      {
        question: "Can clients see Scout anywhere?",
        answer:
          "With white label on, reports and proposals show your logo and color and the Scout link is removed.",
      },
      {
        question: "What happens when a client accepts a proposal?",
        answer:
          "The accept page marks the deal won, records the revenue on your overview, and the deal moves to Won on the pipeline.",
      },
    ],
  },
];

export function getAudience(id: string): Audience | undefined {
  return AUDIENCES.find((audience) => audience.id === id);
}
