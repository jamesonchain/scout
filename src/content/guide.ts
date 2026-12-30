import { MERCHANT_OF_RECORD, REFUND_WINDOW_DAYS } from "@/config/billing";
import { getPlan, LEAD_EXPORT_DAILY_LIMIT } from "@/config/plans";
import { REPORT_TOP_ISSUES } from "@/config/reports";
import { routes } from "@/config/routes";
import { SEARCH_LIMITS } from "@/config/search";
import { HOT_LEAD_SCORE, WARM_LEAD_SCORE } from "@/lib/score";
import { formatNumber } from "@/lib/format";
import { planPriceParts } from "@/lib/pricing";

/**
 * How Scout works, in plain words: the one source for the public
 * /how-it-works page, the guide inside the app, the "?" side panels and the
 * first run tour. Plan numbers come from src/config/plans.ts, so the guide
 * can't drift from pricing. Every claim here describes the code today.
 */

export type GuideScreen =
  | "overview"
  | "searches"
  | "leads"
  | "lead"
  | "contacts"
  | "report"
  | "outreach"
  | "outreach-log"
  | "pipeline"
  | "billing"
  | "notifications"
  | "team"
  | "branding"
  | "sender";

export type GuideVisual = { kind: "shot"; screen: GuideScreen; alt: string } | { kind: "score" };

export type GuideSection = {
  id: string;
  title: string;
  /** What it is for, in one sentence. */
  summary: string;
  /** How it works, a paragraph each. */
  body: string[];
  /** When to use it. */
  when: string;
  visual: GuideVisual;
  tryIt: { label: string; href: string };
};

const trial = getPlan("trial");
const starter = getPlan("starter");
const pro = getPlan("pro_monthly");
const proYearly = getPlan("pro_yearly");
const agency = getPlan("agency");
const topup = getPlan("topup");
const price = (plan: Parameters<typeof planPriceParts>[0]) => planPriceParts(plan).amount;

export const GUIDE_SECTIONS: readonly GuideSection[] = [
  {
    id: "dashboard",
    title: "Dashboard",
    summary: "Your day at a glance: new leads, the best opportunities, what needs a follow up and the money in your pipeline.",
    body: [
      "The dashboard is a grid of widgets: leads found, top opportunities, reports viewed, pipeline value, revenue won, next steps due, credits left and recent activity.",
      "Choose Customize to add, remove, reorder and resize widgets. Your layout is saved for you, and on a phone the widgets stack in one column.",
    ],
    when: "Start here each day to see who opened a report, which follow ups are due and which new leads score highest.",
    visual: { kind: "shot", screen: "overview", alt: "The Scout dashboard with lead, pipeline and credit widgets" },
    tryIt: { label: "Open the dashboard", href: routes.overview },
  },
  {
    id: "searches",
    title: "Searches",
    summary: "Find local businesses of one kind in any city, region or country.",
    body: [
      "Type a niche, like dentists or plumbers, and a place. Scout looks them up on OpenStreetMap and adds map listings where OpenStreetMap is thin. Large areas are searched piece by piece, and Load more goes further out.",
      `Searching never uses credits. To keep the free map sources working for everyone, a workspace can run ${SEARCH_LIMITS.activePerWorkspace} searches at once and start ${SEARCH_LIMITS.perDay} a day.`,
      "Businesses listed under another trade are hidden from the results, with a link to show them anyway.",
      "Branches of big chains and franchises, like KFC, Domino's, Shoprite, banks and phone network shops, are hidden too: they have corporate websites and their own marketing teams. Show chains brings them back, and unlocking one never uses a credit.",
    ],
    when: "Whenever you want new prospects: a new niche, a new town, or a bigger area around one you already searched.",
    visual: { kind: "shot", screen: "searches", alt: "A finished search with the businesses Scout found" },
    tryIt: { label: "Start a search", href: routes.newSearch },
  },
  {
    id: "leads",
    title: "Leads",
    summary: "Every business you have found, in one table you can sort, filter and save views of.",
    body: [
      "Each row shows the business, its website (or No website), category, city, rating, phone and Opportunity Score. Small icons mark businesses with no website and those where Scout found a contact.",
      "The totals above the table (all leads, hot leads, no website, contacts found) double as quick filters. Filter by search, score or status, choose which columns to show, and save the view to come back to.",
      "Select leads to scan them in bulk. To take leads into your CRM, add them to the pipeline first: exports come from there.",
    ],
    when: "After a search, to choose who is worth your time. Sort by Opportunity Score and start at the top.",
    visual: { kind: "shot", screen: "leads", alt: "The leads table sorted by Opportunity Score" },
    tryIt: { label: "Open your leads", href: routes.leads },
  },
  {
    id: "scan",
    title: "Scan",
    summary: "A full audit of a business's website, in about a minute.",
    body: [
      "Opening a lead with a website starts its scan. Scout loads the site on desktop and mobile, runs Google PageSpeed, checks links, search basics, security and the things that turn visitors into customers, and takes screenshots.",
      "The first scan of a business uses 1 credit and unlocks the lead for good. Scans are reused for 14 days, and scanning the same lead again is free.",
      "The result is a website health from 0 to 100 (higher is better), weighted from a score for each category, and a list of issues, worst first, each with a plain English fix. The lead's Opportunity Score is a separate number: higher means the business needs you more.",
    ],
    when: "When a lead looks promising. Scan in bulk from the leads table, which shows the credit cost before you confirm.",
    visual: { kind: "shot", screen: "lead", alt: "A scanned lead with its website health, screenshots and issues" },
    tryIt: { label: "Pick a lead to scan", href: routes.leads },
  },
  {
    id: "score",
    title: "Opportunity Score",
    summary: "One number from 0 to 100 for how good a pitch this business is.",
    body: [
      "It adds three parts. Website, up to 60 points: how much the site needs work, from its scan, or 55 of 60 for a business with no website at all. Business, up to 25: how many reviews it has and its rating, so busy, well liked businesses rank higher. Reach, up to 15: the best way Scout found to contact it, from a person's email down to a social page.",
      `${HOT_LEAD_SCORE} and up is a Hot lead: a business that clearly needs help and is worth contacting first. ${WARM_LEAD_SCORE} to ${HOT_LEAD_SCORE - 1} is a Warm lead. Below ${WARM_LEAD_SCORE} is Low priority: the site is fine, the business is quiet, or there is no good way to reach it.`,
      "Every lead page shows the three parts, and they add up to the number in the table. Ties sort by review count.",
    ],
    when: "To decide the order you work in. Hot leads first; Low priority leads usually aren't worth a pitch.",
    visual: { kind: "score" },
    tryIt: { label: "See your hot leads", href: routes.leads },
  },
  {
    id: "contacts",
    title: "Contacts",
    summary: "The public emails, phone numbers and social pages Scout found for a business.",
    body: [
      "Scout looks in order and stops once it finds an email, phone or WhatsApp number: its map listing, its own website (the home page and up to two contact or team pages), its Google Maps listing, then public directory listings that name it. Facebook and Instagram pages it finds along the way are kept, but Scout keeps looking for a direct line, and its brand profile adds social pages. Each contact shows where it came from and how sure Scout is that it reaches the business.",
      "Every lead has a How to reach line: email, phone, WhatsApp, Instagram DM, Facebook message or contact form, or No contact found. The leads table and search results show only businesses with a way to reach them; untick Has a way to reach them to see the rest. A lead Scout can't reach never uses a credit.",
      "Scout only collects public business details. It never guesses or tests email addresses, and never reads anything behind a login, including Facebook and Instagram pages themselves.",
      "Each email has Open in email app and Copy email; each phone has Call and Copy SMS text, filled with the template you chose. WhatsApp shows only when the business publishes it, on its website or its listing, and Scout says where it found it. A mobile number in a country where businesses commonly use WhatsApp says WhatsApp may work, not confirmed, with Call first. Landlines, office lines, toll free and VoIP numbers, and numbers in the US and Canada, get Call only unless the business lists WhatsApp. Scout never checks numbers with outside WhatsApp lookup services.",
    ],
    when: "Before you reach out, to pick the best way in. A person's email beats a shared inbox, and a shared inbox beats a contact form.",
    visual: { kind: "shot", screen: "contacts", alt: "The contacts Scout found for a lead, with where each came from" },
    tryIt: { label: "Open a lead", href: routes.leads },
  },
  {
    id: "reports",
    title: "Reports and redesign previews",
    summary: "A shareable audit in the business's own colors, with a picture of what their site could look like.",
    body: [
      `Scout makes the report when you open a scanned lead. It shows the website health, the top ${REPORT_TOP_ISSUES} issues with fixes, desktop and phone screenshots, and your name and booking link. Share the link or download a PDF.`,
      "The redesign preview draws a modern homepage with the business's logo, colors, name, niche and city, next to their current site on a before and after slider.",
      "You see when a report is opened and how often. Reports are free once a lead is unlocked, and every template links to it.",
    ],
    when: "With your first message. A report they can check for themselves does more than any claim in an email.",
    visual: { kind: "shot", screen: "report", alt: "A Scout audit report with the site's overall health and a score for each area" },
    tryIt: { label: "See a sample report", href: routes.examples },
  },
  {
    id: "templates",
    title: "Templates and outreach",
    summary: "Ready emails, WhatsApp and SMS messages, direct messages and call and walk in scripts, filled with the lead's real details and signed by you.",
    body: [
      "Emails: No website, Weak or outdated website, Slow or broken on mobile, Not showing on Google, two follow ups and a breakup email. Messages: a short opener under 300 characters and a follow up. Instagram or Facebook: a direct message under 300 characters, for businesses found only on social pages. Call script: a short opener, why you're calling, a question, the offer, asking for a short meeting, and answers to how much it costs, send me an email and not interested. In person: a 30 second walk in script, with Get directions to the address.",
      "The panel and the outreach log open on the best way in that Scout actually found, in this order: WhatsApp when the business publishes it, email, a phone call, an Instagram or Facebook message, the contact form, then a visit in person. A number that may be on WhatsApp starts with the call script. You can switch to any other channel. Channels Scout didn't find are left out: with no email there is no Email tab, a line that can't take texts has no SMS tab, and a note names the channel to use instead, such as Call them instead.",
      "Scout marks the template that fits each lead and fills it with the business name, city, niche, the top issues from the scan, the report link and your sender profile. Edit anything before you send.",
      "Open in email app or WhatsApp, or copy the text. Message on Instagram or Facebook copies the message and opens their page, so you paste it into the chat. Scout never sends anything for you: every message goes from your own email or phone. Save your own version of any template in Settings, Templates.",
    ],
    when: "When you are ready to reach out. Start with the recommended template; it changes to the next follow up as you send.",
    visual: { kind: "shot", screen: "outreach", alt: "A filled outreach template on a lead page, ready to open in WhatsApp or copy as a text" },
    tryIt: { label: "Edit your templates", href: routes.settingsTemplates },
  },
  {
    id: "outreach-log",
    title: "Outreach log and follow ups",
    summary: "A record of who you contacted, how, what happened and when to follow up.",
    body: [
      "Opening or copying a template adds it to the lead's outreach log with a suggested follow up date. Log calls, replies, meetings and anything else by hand.",
      "On the follow up date Scout reminds you, in the app and by push or email, depending on your notification settings. Logging a reply or a meeting moves the lead forward in the pipeline.",
    ],
    when: "Every time you contact a lead or hear back, so nothing slips.",
    visual: { kind: "shot", screen: "outreach-log", alt: "The outreach log under the templates: how you reached out, what happened and when to follow up" },
    tryIt: { label: "Open a lead", href: routes.leads },
  },
  {
    id: "pipeline",
    title: "Pipeline",
    summary: "Your deals from first contact to won, on one board.",
    body: [
      "The stages are New, Contacted, Replied, Meeting, Proposal, Won and Lost. Drag a deal between them, or let the outreach log move it for you.",
      "Give each deal a value and a next step with a date. Moving a deal to Won records the revenue, which the dashboard adds up.",
      "Once a lead replies, its card and lead page offer Create mockup: a quick homepage mockup to share as a link or a PDF. Leads with a website start from their redesign preview; leads without one get an example design from their listing, with placeholders for anything Scout doesn't know. Sharing it logs it in the outreach log, then Scout suggests moving the deal to Proposal and pricing the job. You can make one earlier from the lead page's menu.",
      `The Export button saves the leads in your pipeline as a CSV for HubSpot, Pipedrive or Google Sheets, with their contacts, score, issues and report link. Exports are on Starter and above, up to ${LEAD_EXPORT_DAILY_LIMIT} rows a day; leads that are only search results are not exported.`,
    ],
    when: "Once a lead is in conversation. Check it weekly to see what is stuck.",
    visual: { kind: "shot", screen: "pipeline", alt: "The pipeline board with deals in each stage" },
    tryIt: { label: "Open the pipeline", href: routes.pipeline },
  },
  {
    id: "proposals",
    title: "Proposals",
    summary: "A clear offer the business can read and accept online.",
    body: [
      "From a deal, write a proposal: a summary, each part of the work with its price, a timeline, your terms and how long it stays open.",
      "Send the link. You see when it is viewed, and when the business accepts, the deal moves to Won and the revenue is recorded.",
      "Proposals are part of Pro and Agency.",
    ],
    when: "After a good call or meeting, while the business is still keen.",
    visual: { kind: "shot", screen: "pipeline", alt: "The pipeline, where a deal moves to Proposal and then Won" },
    tryIt: { label: "Open the pipeline", href: routes.pipeline },
  },
  {
    id: "credits",
    title: "Credits and plans",
    summary: "What uses a credit, what each plan includes and how refunds work.",
    body: [
      "One credit unlocks one lead: the first scan of a business with a website, or the first pitch for one without. Searching, rescans, contacts, reports, templates and follow ups are free. Credits never expire.",
      "A lead Scout finds no way to reach is free, and so is a branch of a chain or franchise. If an unreachable lead was already unlocked, for example by a scan before its contacts were checked, the credit comes back on its own as soon as Scout finds nothing.",
      `The free trial has ${formatNumber(trial.credits)} leads and a small Scout watermark on reports. Starter is ${formatNumber(starter.credits)} leads for ${price(starter)}, paid once. Pro is ${formatNumber(pro.credits)} leads a month for ${price(pro)} a month or ${price(proYearly)} a year, with white label and proposals. Agency is ${formatNumber(agency.credits)} leads, ${agency.seats} seats and white label for ${price(agency)}, paid once. A top up adds ${formatNumber(topup.credits)} leads for ${price(topup)} on any plan.`,
      `Ask within ${REFUND_WINDOW_DAYS} days of a payment and we refund the leads you haven't used; refunded credits are removed. ${MERCHANT_OF_RECORD}, our merchant of record, handles payments, tax and invoices.`,
    ],
    when: "When the credits meter runs low, or you need white label, proposals or more seats.",
    visual: { kind: "shot", screen: "billing", alt: "Billing settings with the credit balance, plans and purchase history" },
    tryIt: { label: "See plans and credits", href: routes.settingsBilling },
  },
  {
    id: "notifications",
    title: "Notifications",
    summary: "A nudge when something needs you: a scan finished, a report opened, a follow up due.",
    body: [
      "The bell in the top bar lists scan finished, report opened, reply logged, proposal accepted, payment received, credits low and next step due, each linking to the right page.",
      "In Settings, Notifications, choose in app, push and email for each one. Push works on desktop and phone once you allow it; on an iPhone, add Scout to your Home Screen first.",
    ],
    when: "Set them once, so you hear about opened reports and due follow ups without checking.",
    visual: { kind: "shot", screen: "notifications", alt: "Notification settings with in app, push and email for each event" },
    tryIt: { label: "Choose notifications", href: routes.settingsNotifications },
  },
  {
    id: "team",
    title: "Team seats",
    summary: "Share one workspace, its leads and its pipeline with teammates.",
    body: [
      `Agency includes ${agency.seats} seats; the other plans have one. Invite teammates by email from Settings, Team, as an admin or a member.`,
      "Everyone shares leads, credits, templates, the do not contact list and the pipeline. Each person has their own sender profile and sends from their own email.",
    ],
    when: "When more than one person finds or pitches leads.",
    visual: { kind: "shot", screen: "team", alt: "Team settings with members and an invite form" },
    tryIt: { label: "Manage your team", href: routes.settingsTeam },
  },
  {
    id: "white-label",
    title: "White label",
    summary: "Reports and proposals under your own brand.",
    body: [
      "On Pro and Agency, your reports and proposals show your logo and color instead of Scout's, and the Scout link is removed. Turn it on in Settings, Branding.",
      "Reports made on the free trial carry a small Scout watermark.",
    ],
    when: "When you send reports to clients as your own agency.",
    visual: { kind: "shot", screen: "branding", alt: "Branding settings: the call to action on every report, and white label options" },
    tryIt: { label: "Set up branding", href: routes.settingsBranding },
  },
  {
    id: "settings",
    title: "Settings and sender profile",
    summary: "Your workspace, your profile and how your messages sign.",
    body: [
      "The sender profile is how your templates sign and describe your work: your name, business or studio, what you do, portfolio link, starting price and signature. Each teammate has their own.",
      "Settings also hold your price range and business address for cold email rules, the do not contact list, templates, branding, team, notifications and billing.",
    ],
    when: "Before your first message, so every template sounds like you.",
    visual: { kind: "shot", screen: "sender", alt: "The sender profile form in outreach settings" },
    tryIt: { label: "Fill your sender profile", href: `${routes.settingsOutreach}#sender-profile` },
  },
];

export type GuideSectionId = (typeof GUIDE_SECTIONS)[number]["id"];

/** The journey across the top of the guide, each step pointing at its section. */
export const GUIDE_STEPS: readonly { label: string; text: string; section: string }[] = [
  { label: "Search", text: "Find businesses by niche and place.", section: "searches" },
  { label: "Scan", text: "Audit their websites.", section: "scan" },
  { label: "Contact", text: "See how to reach them.", section: "contacts" },
  { label: "Pitch", text: "Send a filled template.", section: "templates" },
  { label: "Track", text: "Log it and follow up.", section: "outreach-log" },
  { label: "Win", text: "Send a proposal and close.", section: "proposals" },
];

/** The first run tour: five stops, each showing its guide section's picture and summary. */
export const TOUR_SECTION_IDS = ["searches", "leads", "scan", "templates", "pipeline"] as const;

export const GUIDE_FAQ: readonly { question: string; answer: string }[] = [
  {
    question: "Where does Scout's data come from?",
    answer:
      "Businesses come from OpenStreetMap and public map listings. City suggestions in the location field come from GeoNames, kept in Scout's own database. Website details come from scanning each business's public website, with speed measured by Google PageSpeed Insights. Logos, colors and social pages come from the business's public brand profile. Contacts come from the business's listing, its website, its Google Maps listing and public directory listings, in that order, stopping once one gives an email or phone number. Scout never reads anything behind a login.",
  },
  {
    question: "Is it okay to contact these businesses?",
    answer:
      "Contacting a business about its own website is generally allowed, but the rules depend on the country: CAN-SPAM in the US, PECR and UK GDPR in the UK, GDPR in the EU. Send one message at a time from your own email, say who you are, and stop when asked. Every template has an opt out line, and the do not contact list keeps anyone who asks off your list. Our cold email guide covers the basics; it is not legal advice.",
  },
  {
    question: "What uses a credit?",
    answer:
      "Unlocking a lead: the first scan of a business with a website, or the first pitch for one without. Everything after that for the same lead is free, and so is searching. A lead Scout can't find any way to reach is free too, and if it was charged first, the credit comes back automatically. Branches of chains and franchises are always free.",
  },
  {
    question: "Can I get a refund?",
    answer: `Yes, within ${REFUND_WINDOW_DAYS} days of a payment, for the leads you haven't used. Refunded credits are removed from your workspace.`,
  },
  {
    question: "Can I cancel anytime?",
    answer:
      "Yes. Only Pro renews, and you can cancel it in Settings, Billing at any time. It stays active until the end of the period you paid for, and you keep the credits you already received. Starter, Agency and top ups are paid once.",
  },
];

/** A section by id; throws for an unknown id so a typo fails the build, not the page. */
export function guideSection(id: string): GuideSection {
  const section = GUIDE_SECTIONS.find((s) => s.id === id);
  if (!section) throw new Error(`Unknown guide section: ${id}`);
  return section;
}
