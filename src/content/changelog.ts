export type ChangelogEntry = {
  /** ISO date, YYYY-MM-DD. */
  date: string;
  title: string;
  summary: string;
  changes: readonly string[];
};

/** What shipped, newest first. Dates come from the commit history. */
export const CHANGELOG: readonly ChangelogEntry[] = [
  {
    date: "2026-12-25",
    title: "Merry Christmas from Scout",
    summary: "A light Christmas look until January 6, then Scout goes back to normal on its own.",
    changes: [
      "Gentle falling snow on the home page and your dashboard, with a snowflake in the header to turn it off",
      "A Santa hat on the S in the logo and the browser tab",
      "A short Christmas message at the top of the site and the app that you can dismiss",
      "Festive touches in empty screens and a Christmas welcome when you buy a plan",
      "No snow for anyone who asks their device for less motion",
    ],
  },
  {
    date: "2026-12-24",
    title: "A proper welcome to your plan",
    summary: "Buying a plan or a top up now ends with a welcome: what you get, and where to start.",
    changes: [
      "A welcome on your return from checkout with your plan's benefits, your new balance and your first steps",
      "A welcome email with the same, plus where to find your receipt and invoices",
      "Brand kits now load when you open a lead, so scans finish sooner",
    ],
  },
  {
    date: "2026-12-24",
    title: "How Scout works",
    summary: "A plain words guide to every part of Scout, on the website and inside the app.",
    changes: [
      "A new How it works page: search, scan, contact, pitch, track and win, with a real screenshot for each part",
      "The same guide inside the app, with search, from the sidebar's Help link or Cmd K",
      "A ? beside every page title opens the matching guide section in a side panel",
      "A short tour of searches, leads, scans, templates and the pipeline the first time you open Scout, with Replay tour in the guide",
      "Answers on data sources, contacting businesses, credits, refunds and cancelling",
    ],
  },
  {
    date: "2026-12-24",
    title: "Outreach templates",
    summary: "Every lead gets ready emails, messages and a call script, filled with its real details and signed by you.",
    changes: [
      "Emails for no website, a weak site, a slow mobile site and Google, two follow ups and a breakup email",
      "WhatsApp and SMS openers and follow ups, and a 30 second call script with answers to common questions",
      "The template that fits each lead is marked, and moves to the next follow up as you send",
      "Open in your email app or WhatsApp, or copy, from the outreach panel or any contact found",
      "Each send is logged with a suggested follow up date",
      "A sender profile in Settings, and your own versions of any template for your workspace",
    ],
  },
  {
    date: "2026-12-24",
    title: "A clearer leads table and a fairer score",
    summary: "The leads table breathes, and the Opportunity Score now weighs the business and how to reach it, not only the website.",
    changes: [
      "Opportunity Score in three parts: the website, the business's reviews and rating, and the best contact found, with the breakdown on each lead",
      "Ties go to the business with more reviews, and very few leads reach 100",
      "Totals for all leads, hot leads, no website and contacts found that double as quick filters",
      "Listings under another trade are hidden from a search's results, with a link to show them anyway",
      "One line per business with small icons for no website and contact found, and a card list on phones",
    ],
  },
  {
    date: "2026-12-23",
    title: "Find businesses anywhere, with their contacts",
    summary: "Search any niche in any city, region or country, including businesses that have no website yet.",
    changes: [
      "Worldwide search from OpenStreetMap, with map listings where it is thin, free of credits",
      "Whole cities searched piece by piece, with Load more to go further out",
      "No website leads with their own badge, filter, score and pitch",
      "Public emails, phones, WhatsApp, social pages and owner names found when you scan a lead",
      "Gmail, Outlook and WhatsApp buttons, an outreach log with follow up reminders and a do not contact list",
      "CRM export for HubSpot, Pipedrive and Google Sheets on Starter and above",
    ],
  },
  {
    date: "2026-12-23",
    title: "Marketing site and sample reports",
    summary: "A public site with an interactive demo, real sample reports and honest pricing.",
    changes: [
      "Home page with a demo you can click through without signing up",
      "Sample reports made by Scout on real local business websites",
      "Pricing, features, blog, help center and pages for web designers, SEO freelancers and agencies",
      "Privacy policy, terms and a refund policy that match how billing works",
      "Scans now spot sites that block automated visitors, and leave those measurements out instead of scoring a bot wall",
    ],
  },
  {
    date: "2026-12-22",
    title: "Billing, credits and white label",
    summary: "Plans and top ups through Polar, with credits granted the moment a payment clears.",
    changes: [
      "Starter, Pro monthly, Pro yearly, Agency and Top up plans",
      "Checkout through Polar, our merchant of record, with invoices on the billing page",
      "Refunds and lost chargebacks take back a matching share of credits",
      "White label reports and proposals on Pro and Agency",
    ],
  },
  {
    date: "2026-12-22",
    title: "Pipeline and proposals",
    summary: "Track every deal from first email to won.",
    changes: [
      "A drag and drop pipeline: New, Contacted, Replied, Meeting, Proposal, Won, Lost",
      "Deal values, next step dates and reminder emails",
      "Proposals with scope, price, timeline and terms, and a public page where clients accept them",
      "Revenue won on the overview",
    ],
  },
  {
    date: "2026-12-22",
    title: "Outreach drafts",
    summary: "Cold emails that mention the real problems on each site.",
    changes: [
      "First emails in friendly, direct and expert tones, two follow ups and five subject lines",
      "Edit any draft in place, then copy it or open it in your email app",
      "A help article on the rules for cold email in the US, UK, EU, Canada and Australia",
    ],
  },
  {
    date: "2026-12-22",
    title: "Audit reports and redesign previews",
    summary: "A report page in the prospect's own brand, with a preview of a better homepage.",
    changes: [
      "Public report pages in the business's colors with its logo, score, top issues and screenshots",
      "Redesign previews with AI-written copy and a before and after slider",
      "PDF download",
      "An email to you the first time a prospect opens their report",
    ],
  },
  {
    date: "2026-12-22",
    title: "Leads table and lead profiles",
    summary: "Every lead in one table, and everything about one lead on one page.",
    changes: [
      "Sort, filter, saved views, column visibility, bulk scan and CSV export",
      "Lead pages with screenshots, the score, issues, brand kit, contacts, notes and activity",
      "Credits spent through a ledger: the first scan of a lead uses one credit",
    ],
  },
  {
    date: "2026-12-22",
    title: "Website scans and the Opportunity Score",
    summary: "Each site checked like a visitor would see it, and scored from 0 to 100.",
    changes: [
      "Desktop and mobile screenshots, brand colors, logo and social links",
      "Google PageSpeed Insights on mobile and desktop",
      "Checks across speed, mobile, search, conversion, design age, trust, accessibility, security and links",
      "Every issue has a severity and a plain English fix",
      "Scans are kept for 14 days and shared by domain",
    ],
  },
  {
    date: "2026-12-22",
    title: "Lead search",
    summary: "Search a niche and a city to find local businesses with websites.",
    changes: [
      "Business listings, with OpenStreetMap to fill gaps",
      "Duplicates removed by domain",
      "Searches run in the background, with results appearing as they arrive",
    ],
  },
  {
    date: "2026-12-22",
    title: "Accounts, workspaces and the app shell",
    summary: "Sign in, set up, and find your way around.",
    changes: [
      "Sign in with a magic link or Google",
      "A workspace for every account, with team invites for Agency",
      "Onboarding that ends on your first search",
      "Collapsible sidebar, Cmd K menu, credits meter, overview and settings",
    ],
  },
];
