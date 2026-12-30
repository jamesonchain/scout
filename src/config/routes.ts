/** Central route paths so links and redirects never drift. */
export const routes = {
  home: "/",
  login: "/login",
  /** POST only: ends the session and goes to /login in one response. */
  signOut: "/sign-out",
  /** Same sign in steps, worded for someone new. */
  signup: "/signup",
  onboarding: "/onboarding",
  overview: "/overview",
  searches: "/searches",
  newSearch: "/searches/new",
  search: (id: string) => `/searches/${id}`,
  leads: "/leads",
  lead: (id: string) => `/leads/${id}`,
  /** The quote builder for a lead: suggested line items priced at the person's rate. */
  leadQuote: (id: string) => `/leads/${id}/quote`,
  /** The mockup editor for a lead: tweak it, then share it as a link or PDF. */
  leadMockup: (id: string) => `/leads/${id}/mockup`,
  pipeline: "/pipeline",
  proposal: (id: string) => `/proposals/${id}`,
  settings: "/settings",
  settingsProfile: "/settings/profile",
  settingsTeam: "/settings/team",
  settingsBranding: "/settings/branding",
  settingsOutreach: "/settings/outreach",
  settingsTemplates: "/settings/templates",
  settingsBilling: "/settings/billing",
  settingsNotifications: "/settings/notifications",
  /** Admin area, limited to ADMIN_EMAILS. */
  admin: "/admin",
  adminCosts: "/admin/costs",
  adminFunnel: "/admin/funnel",
  /** Profit report CSV for a date range. */
  adminProfitCsv: "/admin/profit.csv",
  /** Redirects to an order's invoice or receipt at the payment provider. */
  invoice: (orderId: string) => `/api/billing/invoices/${orderId}`,
  invite: (token: string) => `/invite/${token}`,
  /** Public audit report shared with a prospect. */
  report: (slug: string) => `/r/${slug}`,
  reportPdf: (slug: string) => `/r/${slug}/pdf`,
  /** Public homepage mockup shared with a prospect, and its PDF. */
  mockup: (slug: string) => `/m/${slug}`,
  mockupPdf: (slug: string) => `/m/${slug}/pdf`,
  /** Public proposal a prospect reads and accepts. */
  publicProposal: (slug: string) => `/p/${slug}`,
  help: "/help",
  helpArticle: (slug: string) => `/help/${slug}`,
  pricing: "/pricing",
  /** The guide to every part of Scout, public and inside the app. */
  howItWorks: "/how-it-works",
  /** The same guide inside the app, with search and the tour. */
  appHelp: "/app/help",
  /** Where a payment provider returns the buyer; opens the billing page. */
  appBilling: "/app/billing",
  features: "/features",
  examples: "/examples",
  example: (slug: string) => `/examples/${slug}`,
  forAudience: (audience: string) => `/for/${audience}`,
  blog: "/blog",
  blogPost: (slug: string) => `/blog/${slug}`,
  changelog: "/changelog",
  privacy: "/privacy",
  terms: "/terms",
  refundPolicy: "/refund-policy",
  acceptableUse: "/acceptable-use",
  /** Served by the service worker when a page can't load offline. */
  offline: "/offline",
} as const;

/** Path prefixes that need a signed in user. The proxy redirects early; pages re-check. */
export const PROTECTED_PREFIXES = [
  "/overview",
  "/onboarding",
  "/searches",
  "/leads",
  "/pipeline",
  "/reports",
  "/proposals",
  "/settings",
  "/billing",
  "/admin",
  "/app",
] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
