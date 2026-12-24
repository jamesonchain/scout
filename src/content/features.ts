import type { ProductScreen } from "@/components/marketing/product-shot";
import { getPlan, LEAD_EXPORT_DAILY_LIMIT } from "@/config/plans";
import { DEFAULT_PIPELINE_STAGES } from "@/config/pipeline";
import { SCAN_CACHE_DAYS } from "@/config/scan";
import { CATEGORY_ORDER, SCORE_CATEGORIES } from "@/config/score-categories";

export type Feature = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  points: readonly string[];
  /** A real app screenshot, or "report" for a sample report's redesign. */
  visual: ProductScreen | "report";
  visualAlt: string;
};

const categoryNames = CATEGORY_ORDER.map((c) => SCORE_CATEGORIES[c].label.toLowerCase());
const stageNames = DEFAULT_PIPELINE_STAGES.map((s) => s.name);

/** What Scout does, in the order a freelancer uses it. Every claim matches the app. */
export const FEATURES: readonly Feature[] = [
  {
    id: "find",
    eyebrow: "Find",
    title: "Businesses anywhere in the world, with or without a website",
    description:
      "Type a niche and any city, region or country. Scout searches OpenStreetMap first and map listings where it is thin, covers a whole city piece by piece, and removes duplicates by name, address and phone. Finding businesses costs no credits.",
    points: [
      "A niche picker, or describe the business in your own words",
      "Businesses with no website get their own badge, filter and pitch",
      "Load more to search further out, nearest first",
      "Filter by website, contacts found, score, distance, category and country",
    ],
    visual: "leads",
    visualAlt: "The Scout leads table with real businesses, their Opportunity Scores, ratings and phone numbers",
  },
  {
    id: "contacts",
    eyebrow: "Contacts",
    title: "The contact details each business publishes",
    description:
      "When you scan a lead, Scout reads its homepage and its contact, about and team pages, and adds what its map listing shows. Each contact is labelled with where it came from and how sure Scout is.",
    points: [
      "Emails, phones, WhatsApp, contact forms and social pages",
      "Owner or manager names when the site states them",
      "Emails checked for a working mail domain; shared inboxes marked apart from named ones",
      "Public business details only: nothing behind a login, no personal addresses",
    ],
    visual: "lead",
    visualAlt: "A Scout lead page for a real business with its score and details",
  },
  {
    id: "audit",
    eyebrow: "Audit",
    title: "An Opportunity Score for every site, with fixes in plain English",
    description: `Scout loads each site like a visitor would, runs Google PageSpeed on phone and desktop, and checks ${categoryNames.length} areas: ${categoryNames.slice(0, -1).join(", ")} and ${categoryNames.at(-1)}.`,
    points: [
      "One score from 0 to 100 that weighs the site's problems, the business's reviews and how you can reach it",
      "Every issue has a severity and a fix a business owner understands",
      "Desktop and phone screenshots, brand colors, logo and social links",
      `Scans are reused for ${SCAN_CACHE_DAYS} days, so a second look is free`,
    ],
    visual: "lead",
    visualAlt: "A Scout lead page with its Opportunity Score, category bars and screenshots",
  },
  {
    id: "report",
    eyebrow: "Report",
    title: "A report in their colors, with a redesign of their homepage",
    description:
      "Share a link the business owner will actually open: their logo, their brand color, the issues that cost them customers, and a preview of a modern homepage built from their real services.",
    points: [
      "Before and after slider against their current site",
      "Your name, photo and booking link as the call to action",
      "Download as PDF for email attachments or meetings",
      "An email the moment the prospect first opens it",
    ],
    visual: "report",
    visualAlt: "A redesign preview Scout drew for a real business in its own colors",
  },
  {
    id: "pitch",
    eyebrow: "Pitch",
    title: "A ready pitch that names the real problems",
    description:
      "Scout fills its templates with the lead's real details: the business name, city and niche, the top issues from the scan, the report link and your sender profile. Businesses with no website get a pitch for their first one. You edit and send it yourself.",
    points: [
      "Emails for no website, a weak site, a slow mobile site and Google, plus follow ups",
      "WhatsApp and SMS openers and a 30 second call script",
      "Open in your email app or WhatsApp; every send is logged with a follow up date",
      "Scout never sends for you: no shared sending domains, no bulk blasts",
    ],
    visual: "outreach",
    visualAlt: "The outreach panel on a real lead: a short WhatsApp or SMS opener filled with its name, city and report link",
  },
  {
    id: "close",
    eyebrow: "Close",
    title: "A pipeline and proposals that take you to won",
    description: `Track every conversation on a board from ${stageNames[0]} to ${stageNames.at(-2)}. Send a proposal with a price, timeline and terms, and let the client accept it online.`,
    points: [
      `${stageNames.length} stages: ${stageNames.join(", ")}`,
      "Deal values, next steps and reminder emails on the day",
      "Proposals with an accept page that marks the deal won",
      "Revenue won adds up on your overview",
    ],
    visual: "pipeline",
    visualAlt: "The Scout pipeline board with real leads in the New column",
  },
];

/** Smaller capabilities listed under the main features. */
export const MORE_FEATURES: readonly { title: string; description: string }[] = [
  {
    title: "CRM export",
    description: `On Starter and above, export the leads in your pipeline with their contacts, score, issues and report link, ready for HubSpot, Pipedrive or Google Sheets. Up to ${LEAD_EXPORT_DAILY_LIMIT} rows a day.`,
  },
  {
    title: "Outreach log",
    description: "Log each email, call or message and its outcome. Pick a follow up date and Scout reminds you on the day.",
  },
  {
    title: "Do not contact list",
    description: "Add emails, domains or phone numbers your workspace must never contact, and Scout will not draft a pitch for them.",
  },
  {
    title: "White label",
    description: `On Pro and Agency, reports and proposals carry your logo and color, and the Scout link disappears.`,
  },
  {
    title: "Team seats",
    description: `Agency includes ${getPlan("agency").seats} seats. Invite teammates by email to share leads and the pipeline.`,
  },
  {
    title: "Dashboard",
    description: "Widgets you arrange yourself: leads found, top opportunities, report views, pipeline value, revenue won, next steps and credits.",
  },
  {
    title: "Command menu",
    description: "Press Cmd K to jump to any lead, search or page, with shortcuts for the main screens.",
  },
  {
    title: "Light and dark",
    description: "Scout follows your system theme, or pick one. Reports always print cleanly in light.",
  },
  {
    title: "Credits, not seats",
    description: "Pay for the leads you scan. Searching, rescans, reports and drafts cost nothing extra.",
  },
];
