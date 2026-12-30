import { CLEARLY_BELOW_PX } from "../html/fold";
import { homepageOnly } from "../pages";
import type { CategoryResult, HtmlSignals, IssueDraft, ScanInput, SiteFeature, SitePages } from "../types";
import { penaltyScore } from "./weights";

/** "the homepage", or "the homepage and 2 linked pages (/contact, /s/order)": what Scout read. */
export function checkedPagesText(pages: SitePages): string {
  const others = pages.checked.slice(1);
  if (others.length === 0) return "the homepage";
  return `the homepage and ${others.length} linked ${others.length === 1 ? "page" : "pages"} (${others.join(", ")})`;
}

const list = (paths: string[]) => (paths.length === 1 ? paths[0]! : `${paths.slice(0, -1).join(", ")} and ${paths.at(-1)}`);

/**
 * Ways for a visitor to become a customer: a form, a tappable phone number,
 * booking, ordering or quotes. Worded by what Scout saw: a feature on
 * another page is "not on the homepage", one far down the homepage is "only
 * visible after scrolling on phones", and only when no page Scout read has
 * it does the finding say there is none, naming the pages it read.
 */
export function scoreConversion({ html, url, pages }: ScanInput): CategoryResult {
  if (!html) return { score: null, issues: [] };
  const site = pages ?? homepageOnly(url, html);
  const home = site.checked[0];
  const elsewhere = (...features: SiteFeature[]) => {
    for (const feature of features) {
      const page = site.found[feature];
      if (page && page !== home) return { feature, page };
    }
    return null;
  };
  const checked = checkedPagesText(site);
  const unread = site.unread.length > 0 ? list(site.unread) : null;
  const issues: IssueDraft[] = [
    ...contactFormIssues(html, elsewhere("contactForm")?.page ?? null, unread, checked),
    ...phoneIssues(html, elsewhere("phoneLink")?.page ?? null, unread, checked),
    ...bookingIssues(html, elsewhere("booking", "ordering", "quote"), unread, checked),
  ];
  return { score: penaltyScore(issues), issues };
}

function contactFormIssues(html: HtmlSignals, page: string | null, unread: string | null, checked: string): IssueDraft[] {
  if (html.forms.contactForms > 0) return [];
  const homeFix =
    'Add a short enquiry form (name, phone or email, message) near the bottom of the homepage, or a clear "Contact us" button near the top that opens it.';
  if (page) {
    return [
      {
        code: "contact_form_off_homepage",
        category: "conversion",
        severity: "low",
        title: "Contact form not on the homepage",
        description: `There's a contact form on ${page}, but not on the homepage, so visitors have to find that page first. A short form on the homepage catches people who won't click any further.`,
        fix: homeFix,
        evidence: { foundOn: page },
      },
    ];
  }
  if (unread) {
    return [
      {
        code: "contact_form_off_homepage",
        category: "conversion",
        severity: "low",
        title: "Contact form not found on the homepage",
        description: `Scout found no contact form on the homepage and couldn't check ${unread}, so there may be one there. A short form on the homepage catches people who won't click any further.`,
        fix: homeFix,
        evidence: { unread },
      },
    ];
  }
  const hasEmail = html.emailLinks.length > 0;
  return [
    {
      code: "no_contact_form",
      category: "conversion",
      severity: hasEmail ? "medium" : "high",
      title: "No contact form found",
      description: hasEmail
        ? `Scout checked ${checked} and found no contact form, so visitors can only get in touch by opening their own email app, and many won't bother.`
        : `Scout checked ${checked} and found no contact form, so anyone who doesn't want to call has no way to send an enquiry.`,
      fix: "Add a short enquiry form (name, phone or email, message) on the homepage and contact page.",
      evidence: { checked },
    },
  ];
}

function phoneIssues(html: HtmlSignals, page: string | null, unread: string | null, checked: string): IssueDraft[] {
  const headerFix = "Put a tap to call button in the header, so it shows on the first screen on phones.";
  if (html.phoneLinks.length > 0) {
    const top = html.phoneTop?.phoneLink ?? null;
    if (top === null || top <= CLEARLY_BELOW_PX) return [];
    return [
      {
        code: "call_link_below_fold",
        category: "conversion",
        severity: "low",
        title: "Tap to call only visible after scrolling on phones",
        description:
          "The homepage has a tap to call link, but on a phone it only shows after scrolling past the first screen, so visitors who want to call have to look for it.",
        fix: headerFix,
        evidence: { estimatedTopPx: top },
      },
    ];
  }
  if (page || unread) {
    return [
      {
        code: "call_link_off_homepage",
        category: "conversion",
        severity: "medium",
        title: page ? "Tap to call not on the homepage" : "Tap to call not found on the homepage",
        description: page
          ? `There's a tap to call link on ${page}, but not on the homepage, where most phone visitors arrive.`
          : `Scout found no tap to call link on the homepage and couldn't check ${unread}. Most phone visitors arrive on the homepage, so the number should be one tap away there.`,
        fix: headerFix,
        evidence: page ? { foundOn: page } : { unread },
      },
    ];
  }
  return [
    {
      code: "no_click_to_call",
      category: "conversion",
      severity: "high",
      title: "No tap to call link found",
      description: `Scout checked ${checked} and found no tap to call link, so phone visitors have to copy or memorise the number, and many give up.`,
      fix: "Make the phone number a tap to call link and show it in the header on phones.",
      evidence: { checked },
    },
  ];
}

const FEATURE_WORDS: Record<"booking" | "ordering" | "quote", { noun: string; button: string }> = {
  booking: { noun: "online booking", button: "Booking button" },
  ordering: { noun: "online ordering", button: "Order button" },
  quote: { noun: "online quotes", button: "Quote button" },
};

function bookingIssues(
  html: HtmlSignals,
  other: { feature: SiteFeature; page: string } | null,
  unread: string | null,
  checked: string,
): IssueDraft[] {
  const onHome = html.booking.hasBookingLink ? "booking" : html.ordering ? "ordering" : html.quoteRequest ? "quote" : null;
  if (onHome) {
    const top = html.phoneTop?.action ?? null;
    if (top === null || top <= CLEARLY_BELOW_PX) return [];
    const words = FEATURE_WORDS[onHome];
    return [
      {
        code: "booking_below_fold",
        category: "conversion",
        severity: "low",
        title: `${words.button} only visible after scrolling on phones`,
        description: `The homepage offers ${words.noun}, but on a phone the button only shows after scrolling past the first screen, so some visitors never see it.`,
        fix: "Put the button near the top of the homepage, or in the header on phones.",
        evidence: { estimatedTopPx: top },
      },
    ];
  }
  if (other && (other.feature === "booking" || other.feature === "ordering" || other.feature === "quote")) {
    const words = FEATURE_WORDS[other.feature];
    return [
      {
        code: "booking_off_homepage",
        category: "conversion",
        severity: "low",
        title: `${words.noun.charAt(0).toUpperCase()}${words.noun.slice(1)} not on the homepage`,
        description: `There's ${words.noun} on ${other.page}, but no button for it on the homepage, so visitors have to find it first.`,
        fix: `Add a clear ${words.button.toLowerCase()} near the top of the homepage that goes straight to it.`,
        evidence: { foundOn: other.page },
      },
    ];
  }
  if (unread) {
    return [
      {
        code: "booking_off_homepage",
        category: "conversion",
        severity: "low",
        title: "Online booking or ordering not found on the homepage",
        description: `Scout found no way to book, order or ask for a quote on the homepage and couldn't check ${unread}, so there may be one there.`,
        fix: 'Add a clear "Book now", "Order online" or "Get a quote" button near the top of the homepage.',
        evidence: { unread },
      },
    ];
  }
  return [
    {
      code: "no_online_booking",
      category: "conversion",
      severity: "medium",
      title: "No online booking, ordering or quotes found",
      description: `Scout checked ${checked} and found no way to book, order or request a quote online, which is how a growing share of customers prefer to buy.`,
      fix: 'Add a "Book now", "Order online" or "Get a quote" button linked to a booking tool, an ordering page or a quote form.',
      evidence: { checked },
    },
  ];
}
