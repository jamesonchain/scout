export const siteConfig = {
  name: "Scout",
  tagline: "Find local businesses with weak websites. Audit, pitch and close them.",
  description:
    "Scout helps freelancers and small agencies find local businesses with weak websites, audit them in seconds, send a branded report and close the deal.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  accentColor: "#F97316",
} as const;
