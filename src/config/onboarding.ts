/** Services a Scout user sells. Shapes defaults for scans, reports and outreach. */
export const SERVICES = [
  {
    id: "web_design",
    label: "Website design",
    description: "New sites and redesigns for local businesses.",
  },
  {
    id: "seo",
    label: "SEO",
    description: "Rankings, Google Business Profile and local search.",
  },
  {
    id: "web_development",
    label: "Web development",
    description: "Speed, booking, forms and technical fixes.",
  },
  {
    id: "marketing",
    label: "Full service agency",
    description: "Design, SEO and marketing under one roof.",
  },
] as const;

export type ServiceId = (typeof SERVICES)[number]["id"];

export const SERVICE_IDS = SERVICES.map((s) => s.id) as [ServiceId, ...ServiceId[]];

/** Niches that tend to have weak websites and budget to fix them. */
export const SUGGESTED_NICHES = [
  "Dentists",
  "Plumbers",
  "Roofers",
  "HVAC",
  "Electricians",
  "Landscapers",
  "Law firms",
  "Accountants",
  "Chiropractors",
  "Hair salons",
  "Restaurants",
  "Auto repair",
  "Gyms",
  "Real estate agents",
  "Veterinarians",
  "Cleaning services",
] as const;
