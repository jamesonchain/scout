import { routes } from "./routes";

export type NavLink = {
  label: string;
  href: string;
  /** Id of the home page section this link scrolls to when it is used on the home page. */
  section?: string;
};

/** Links in the marketing header, left to right. */
export const MAIN_NAV: readonly NavLink[] = [
  { label: "Home", href: routes.home },
  { label: "How it works", href: routes.howItWorks },
  { label: "Features", href: routes.features, section: "features" },
  { label: "Examples", href: routes.examples, section: "examples" },
  { label: "Pricing", href: routes.pricing, section: "pricing" },
  { label: "Blog", href: routes.blog },
  { label: "Help", href: routes.help },
];

/** Footer columns. */
export const FOOTER_NAV: readonly { title: string; links: readonly NavLink[] }[] = [
  {
    title: "Product",
    links: [
      { label: "How it works", href: routes.howItWorks },
      { label: "Features", href: routes.features },
      { label: "Pricing", href: routes.pricing },
      { label: "Sample reports", href: routes.examples },
      { label: "Changelog", href: routes.changelog },
    ],
  },
  {
    title: "Who it's for",
    links: [
      { label: "Web designers", href: routes.forAudience("web-designers") },
      { label: "SEO freelancers", href: routes.forAudience("seo-freelancers") },
      { label: "Agencies", href: routes.forAudience("agencies") },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Blog", href: routes.blog },
      { label: "Help center", href: routes.help },
      { label: "Cold email rules", href: routes.helpArticle("cold-email") },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: routes.privacy },
      { label: "Terms", href: routes.terms },
      { label: "Refund policy", href: routes.refundPolicy },
      { label: "Acceptable use", href: routes.acceptableUse },
    ],
  },
];
