/** The parts of a mockup homepage, after the hero, in the order they can be shown. */
export const MOCKUP_SECTIONS = ["services", "about", "gallery", "reviews", "hours", "contact"] as const;
export type MockupSectionKey = (typeof MOCKUP_SECTIONS)[number];

/** How the page is laid out, by the kind of business. */
export const MOCKUP_LAYOUTS = ["food", "beauty", "health", "trades", "professional", "fitness", "retail", "general"] as const;
export type MockupLayout = (typeof MOCKUP_LAYOUTS)[number];

/** redesign: from the lead's redesign preview. example: an example design for a business with no website. */
export type MockupKind = "redesign" | "example";

/** What the user can change. Text in [square brackets] is a placeholder for the business's real details. */
export type MockupContent = {
  headline: string;
  subheadline: string;
  ctaLabel: string;
  /** Hex colors. */
  primary: string;
  accent: string;
  layout: MockupLayout;
  /** Every section, in order, with whether it shows. */
  sections: { key: MockupSectionKey; enabled: boolean }[];
  /** The services section's heading: "Menu", "Treatments", "Services". */
  servicesTitle: string;
  services: { title: string; description: string }[];
  about: string;
};

/**
 * The business's real details, copied from its listing when the mockup is
 * made, so the shared page shows the same thing however the lead changes.
 * Null means Scout doesn't know it, and the page shows a placeholder.
 */
export type MockupFacts = {
  businessName: string;
  category: string | null;
  city: string | null;
  address: string | null;
  phone: string | null;
  /** "Monday: 9 AM to 5 PM", one line a day, from the listing. */
  hours: string[] | null;
  rating: number | null;
  reviewCount: number | null;
  /** Where the rating is from: "Google". Null when the listing has none. */
  ratingSource: string | null;
  /** The listing's own photo. */
  photoUrl: string | null;
  logoUrl: string | null;
  /** The current site's address, for a redesign. */
  website: string | null;
  /** Who made it: the sender's name, and their studio when set. */
  senderName: string;
  senderStudio: string | null;
};

/** A placeholder the business fills in: shown in brackets, styled as a placeholder. */
export const isPlaceholder = (text: string) => /^\[.*\]$/.test(text.trim());
