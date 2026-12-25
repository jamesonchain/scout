import type { FaqItem } from "@/content/pricing-faq";
import { CATEGORY_ORDER, SCORE_CATEGORIES } from "@/config/score-categories";
import { SCAN_CACHE_DAYS } from "@/config/scan";

const categoryList = CATEGORY_ORDER.map((id) => SCORE_CATEGORIES[id].label.toLowerCase()).join(", ");

/** Product questions for the home page. Every answer describes what the app does today. */
export const HOME_FAQ: readonly FaqItem[] = [
  {
    question: "Where do the businesses come from?",
    answer:
      "Public data. Scout searches OpenStreetMap for your niche anywhere in the world, and adds map listings where OpenStreetMap is thin. It keeps businesses with or without a website and removes duplicates by name, address and phone.",
  },
  {
    question: "Does Scout find contact details?",
    answer:
      "Yes, the ones a business publishes. Scout starts with its listing and its website (the homepage and contact, about and team pages) for emails, phones, WhatsApp, contact forms, social pages and owner names. If that finds no email or phone number, it checks the business's Google Maps listing, then public directory listings. It checks each email's domain can receive mail and never collects anything behind a login or personal home details. Leads with no way to reach them are hidden by default and never use a credit, and so are branches of big chains and franchises.",
  },
  {
    question: "What does a scan check?",
    answer: `Scout loads the site on desktop and mobile, runs Google PageSpeed Insights, and checks ${categoryList}. Each problem it finds comes with a plain English fix.`,
  },
  {
    question: "What is the Opportunity Score?",
    answer:
      "A number from 0 to 100 for how worth pitching a business is. Most of it is how much the website needs work (or that there is no website at all), then how established the business is from its reviews and rating, and how well you can reach it: a person's email beats a phone number alone. A strong, fast, modern site scores low, so you can skip it.",
  },
  {
    question: "Does Scout send emails for me?",
    answer:
      "No. Scout fills in the emails and you send them from your own inbox, one at a time, with copy and open in email app buttons. Scout never sends bulk or cold email on your behalf.",
  },
  {
    question: "Can I edit the emails?",
    answer:
      "Yes. Every email, message and call script can be edited before you send it, and you can save your own version of any template for your workspace. They mention the real issues found on the site and link to its report.",
  },
  {
    question: "How fresh are the audits?",
    answer: `Scans are kept for ${SCAN_CACHE_DAYS} days, so a site scanned recently opens straight away. After that, Scan again runs a fresh audit, free for any lead you have already unlocked.`,
  },
  {
    question: "What does the prospect see?",
    answer:
      "A report page in their own brand colors with their logo, their score, the top issues, screenshots and a redesign preview, plus your name, photo and booking link. You can also download it as a PDF.",
  },
];
