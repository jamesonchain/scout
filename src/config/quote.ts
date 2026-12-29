import type { IssueCategory } from "@/db/schema";

/**
 * The quote builder's line items and their default hour estimates, in one
 * place to tune. These are Scout's starting guesses at the work, not market
 * prices: every quote is hours × the person's own rate, and they can change
 * any line. Nothing here claims what anyone else charges.
 */

export type QuoteItemId =
  | "starter_site"
  | "extra_page"
  | "contact_form"
  | "map"
  | "basic_seo"
  | "fix_speed"
  | "fix_mobile"
  | "fix_seo"
  | "fix_security"
  | "fix_contact"
  | "fix_booking"
  | "fix_design"
  | "fix_trust"
  | "fix_accessibility"
  | "fix_links"
  | "reviews_section"
  | "locations_page"
  | "formal_design"
  | "compliance_pages";

export type QuoteItem = {
  title: string;
  description: string;
  hours: number;
  /** True for design and build work that grows with the size of the business. */
  scales: boolean;
};

export const QUOTE_ITEMS: Record<QuoteItemId, QuoteItem> = {
  starter_site: {
    title: "Starter website",
    description: "Design and build of a mobile first site: home, about and contact pages, launched on their domain.",
    hours: 16,
    scales: true,
  },
  extra_page: { title: "Page", description: "", hours: 3, scales: true },
  contact_form: { title: "Contact form", description: "A form that sends enquiries straight to their inbox, with spam protection.", hours: 2, scales: false },
  map: { title: "Map and directions", description: "An embedded map with opening hours and a directions link.", hours: 1, scales: false },
  basic_seo: {
    title: "Basic SEO setup",
    description: "Page titles and descriptions, Google Business Profile link, sitemap and analytics.",
    hours: 3,
    scales: false,
  },
  fix_speed: { title: "Speed fixes", description: "Compress images, trim heavy scripts and cache pages so they load fast on phones.", hours: 6, scales: true },
  fix_mobile: { title: "Mobile fixes", description: "Rework the layout for small screens: readable text, tappable buttons, no sideways scrolling.", hours: 6, scales: true },
  fix_seo: { title: "Search fixes", description: "Titles, descriptions, headings and local business details Google needs to list the site.", hours: 4, scales: false },
  fix_security: { title: "Security fixes", description: "HTTPS on every page with a valid certificate and secure redirects.", hours: 2, scales: false },
  fix_contact: { title: "Contact fixes", description: "Tap to call, a working contact form and clear calls to action on every page.", hours: 3, scales: false },
  fix_booking: { title: "Online booking", description: "Let customers book or request an appointment from the site.", hours: 5, scales: false },
  fix_design: { title: "Design refresh", description: "Update the look of the key pages so the site feels current and cared for.", hours: 10, scales: true },
  fix_trust: { title: "Reviews and trust", description: "Show reviews, testimonials and credentials where visitors decide.", hours: 3, scales: false },
  fix_accessibility: { title: "Accessibility fixes", description: "Contrast, alt text, labels and keyboard use, so everyone can read and use the site.", hours: 4, scales: true },
  fix_links: { title: "Broken link fixes", description: "Repair or remove links that lead nowhere.", hours: 1, scales: false },
  reviews_section: { title: "Reviews section", description: "Their best Google reviews on the home page, kept up to date.", hours: 3, scales: false },
  locations_page: { title: "Locations page", description: "A page for each branch with its address, hours and map.", hours: 2, scales: false },
  formal_design: { title: "Formal design polish", description: "A more formal design: restrained type and colour, credentials up front.", hours: 4, scales: false },
  compliance_pages: { title: "Policy and compliance pages", description: "Privacy, terms and the disclosures their profession expects.", hours: 3, scales: false },
};

/** Hours each extra branch adds to the locations page. */
export const HOURS_PER_LOCATION = 1;

/** The quote item that fixes each failing scan category. */
export const FIX_FOR_CATEGORY: Record<IssueCategory, QuoteItemId> = {
  speed: "fix_speed",
  mobile: "fix_mobile",
  seo: "fix_seo",
  security: "fix_security",
  conversion: "fix_contact",
  design: "fix_design",
  trust: "fix_trust",
  accessibility: "fix_accessibility",
  links: "fix_links",
};

/** A scan issue code that asks for online booking rather than contact fixes. */
export const BOOKING_ISSUE_CODE = "no_online_booking";

/** Pages a starter site gets beyond home, about and contact, by the niche Scout matched. */
export const PAGES_BY_NICHE: Record<string, string[]> = {
  restaurants: ["Menu", "Gallery"],
  cafes: ["Menu", "Gallery"],
  bakeries: ["Menu", "Gallery"],
  bars: ["Menu", "Events"],
  hotels: ["Rooms", "Gallery"],
  salons: ["Services and prices", "Gallery"],
  beauty: ["Services and prices", "Gallery"],
  barbers: ["Services and prices"],
  massage: ["Services and prices"],
  tattoo: ["Portfolio"],
  gyms: ["Classes and timetable", "Membership"],
  yoga: ["Classes and timetable"],
  lawyers: ["Practice areas", "Our team"],
  accountants: ["Services", "Our team"],
  insurance: ["Services"],
  "real-estate": ["Listings", "Our team"],
  architects: ["Projects", "Our team"],
  dentists: ["Treatments", "Our team", "New patients"],
  clinics: ["Services", "Our team", "New patients"],
  chiropractors: ["Treatments", "New patients"],
  physiotherapists: ["Treatments", "New patients"],
  opticians: ["Services", "Book an eye test"],
  vets: ["Services", "Our team"],
  photographers: ["Portfolio", "Packages"],
  florists: ["Shop", "Weddings and events"],
  plumbers: ["Services", "Areas covered"],
  electricians: ["Services", "Areas covered"],
  roofers: ["Services", "Past jobs"],
  hvac: ["Services", "Areas covered"],
  contractors: ["Services", "Past projects"],
  painters: ["Services", "Past jobs"],
  landscapers: ["Services", "Past projects"],
  cleaning: ["Services", "Areas covered"],
};

/** Pages for a niche Scout doesn't list. */
export const DEFAULT_PAGES = ["Services"];

/** Professional services that get the formal treatment, with what they get on top. */
export const PROFESSIONAL_GROUPS: { id: "legal" | "medical" | "finance"; label: string; niches: string[]; words: RegExp; pages: string[] }[] = [
  { id: "legal", label: "Law firm", niches: ["lawyers"], words: /\b(law|legal|solicitor|attorney|notar)/i, pages: ["Practice areas"] },
  {
    id: "medical",
    label: "Medical practice",
    niches: ["dentists", "clinics", "chiropractors", "physiotherapists", "opticians"],
    words: /\b(medic|clinic|dental|doctor|health|surgery|hospital)/i,
    pages: ["New patients"],
  },
  {
    id: "finance",
    label: "Financial services",
    niches: ["accountants", "insurance"],
    words: /\b(financ|bank|wealth|mortgage|invest|account|insurance|tax)/i,
    pages: ["Services"],
  },
];

/** A listing with this many reviews is a busy business: more to show and a bigger build. */
export const BUSY_REVIEW_COUNT = 150;

/** How much design and build hours grow for a busy or multi branch business. */
export const LARGER_BUSINESS_FACTOR = 1.25;

/** The suggested range around the total: ±20%. */
export const QUOTE_RANGE_SPREAD = 0.2;

/** Payment terms a proposal can start with. */
export const PAYMENT_TERMS = {
  none: { label: "No payment terms", upfront: null },
  half_upfront: { label: "50% upfront, 50% on launch", upfront: 0.5 },
  full_upfront: { label: "100% upfront", upfront: 1 },
} as const;

export type PaymentTermsId = keyof typeof PAYMENT_TERMS;
