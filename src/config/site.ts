const url = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

/** The app's domain without "www.", from NEXT_PUBLIC_APP_URL. */
export function siteDomain(appUrl: string = url): string {
  return new URL(appUrl).hostname.replace(/^www\./, "");
}

/** Scout's support inbox when SUPPORT_EMAIL is not set. */
export const DEFAULT_SUPPORT_EMAIL = "support@tryscout.website";

/** The support address: SUPPORT_EMAIL when it looks like an email, else the default inbox. */
export function supportEmailFrom(value: string | undefined): string {
  const email = value?.trim();
  return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : DEFAULT_SUPPORT_EMAIL;
}

export const siteConfig = {
  name: "Scout",
  tagline: "Website audits and branded reports that win you clients.",
  description:
    "Scout audits business websites and turns each one into a branded report with a redesign preview and a ready pitch, for freelancers and small agencies. It also finds businesses anywhere in the world that need a better website, with their public contact details.",
  url,
  accentColor: "#F97316",
  /** Where people reach a human: support and legal requests. From SUPPORT_EMAIL, never from the app URL. */
  supportEmail: supportEmailFrom(process.env.SUPPORT_EMAIL),
} as const;
