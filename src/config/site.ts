const url = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

/** The app's domain without "www.", from NEXT_PUBLIC_APP_URL. */
export function siteDomain(appUrl: string = url): string {
  return new URL(appUrl).hostname.replace(/^www\./, "");
}

export const siteConfig = {
  name: "Scout",
  tagline: "Find local businesses with weak websites. Audit, pitch and close them.",
  description:
    "Scout helps freelancers and small agencies find local businesses with weak websites, audit them in seconds, send a branded report and close the deal.",
  url,
  accentColor: "#F97316",
  /** Where people reach a human: support and legal requests, on the app's own domain. */
  supportEmail: `support@${siteDomain(url)}`,
} as const;
