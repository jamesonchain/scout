import { toCsv } from "@/lib/csv";

export const CRM_FORMATS = {
  sheets: { label: "Google Sheets", description: "Every column, ready to sort and filter." },
  hubspot: { label: "HubSpot", description: "Companies with their contact, named the way HubSpot's importer expects." },
  pipedrive: { label: "Pipedrive", description: "Organizations, people and leads for Pipedrive's importer." },
} as const;
export type CrmFormat = keyof typeof CRM_FORMATS;

export function isCrmFormat(value: string | null): value is CrmFormat {
  return value !== null && value in CRM_FORMATS;
}

/** Everything an export row can carry for one lead. */
export type ExportLead = {
  name: string;
  website: string | null;
  domain: string | null;
  category: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  postalCode: string | null;
  country: string | null;
  phone: string | null;
  email: string | null;
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  linkedin: string | null;
  /** An owner or manager the business's own site names. */
  contactName: string | null;
  contactRole: string | null;
  opportunityScore: number | null;
  /** The most important issues, in plain words. */
  topIssues: string[];
  reportUrl: string | null;
  /** "Plumbers in Manchester, UK" */
  foundBy: string | null;
};

/** "Dr Aman Bharti" → ["Aman", "Bharti"]; titles are dropped, the rest is the last name. */
export function splitName(name: string | null): [string, string] {
  if (!name) return ["", ""];
  const parts = name.replace(/^(Dr|Mr|Mrs|Ms|Miss|Prof)\.?\s+/i, "").trim().split(/\s+/);
  return [parts[0] ?? "", parts.slice(1).join(" ")];
}

const issues = (lead: ExportLead) => lead.topIssues.join("; ");
const summary = (lead: ExportLead) =>
  [
    lead.website ? null : "No website.",
    lead.opportunityScore !== null ? `Opportunity Score ${lead.opportunityScore}/100.` : null,
    lead.topIssues.length ? `Top issues: ${issues(lead)}.` : null,
    lead.reportUrl ? `Audit: ${lead.reportUrl}` : null,
  ]
    .filter(Boolean)
    .join(" ");

const COLUMNS: Record<CrmFormat, { header: string; value: (lead: ExportLead) => string | number | null }[]> = {
  sheets: [
    { header: "Business", value: (l) => l.name },
    { header: "Website", value: (l) => l.website ?? "No website" },
    { header: "Opportunity Score", value: (l) => l.opportunityScore },
    { header: "Top issues", value: issues },
    { header: "Report link", value: (l) => l.reportUrl },
    { header: "Email", value: (l) => l.email },
    { header: "Phone", value: (l) => l.phone },
    { header: "WhatsApp", value: (l) => l.whatsapp },
    { header: "Contact name", value: (l) => l.contactName },
    { header: "Contact role", value: (l) => l.contactRole },
    { header: "Instagram", value: (l) => l.instagram },
    { header: "Facebook", value: (l) => l.facebook },
    { header: "LinkedIn", value: (l) => l.linkedin },
    { header: "Category", value: (l) => l.category },
    { header: "Address", value: (l) => l.address },
    { header: "City", value: (l) => l.city },
    { header: "Region", value: (l) => l.region },
    { header: "Postal code", value: (l) => l.postalCode },
    { header: "Country", value: (l) => l.country },
    { header: "Found by", value: (l) => l.foundBy },
  ],
  hubspot: [
    { header: "Company name", value: (l) => l.name },
    { header: "Company Domain Name", value: (l) => l.domain },
    { header: "Website URL", value: (l) => l.website },
    { header: "Phone Number", value: (l) => l.phone },
    { header: "Street Address", value: (l) => l.address },
    { header: "City", value: (l) => l.city },
    { header: "State/Region", value: (l) => l.region },
    { header: "Postal Code", value: (l) => l.postalCode },
    { header: "Country/Region", value: (l) => l.country },
    { header: "Email", value: (l) => l.email },
    { header: "First Name", value: (l) => splitName(l.contactName)[0] || null },
    { header: "Last Name", value: (l) => splitName(l.contactName)[1] || null },
    { header: "Job Title", value: (l) => l.contactRole },
    { header: "Description", value: summary },
    { header: "Facebook Company Page", value: (l) => l.facebook },
    { header: "LinkedIn Company Page", value: (l) => l.linkedin },
    { header: "Scout Opportunity Score", value: (l) => l.opportunityScore },
    { header: "Scout Report URL", value: (l) => l.reportUrl },
  ],
  pipedrive: [
    { header: "Lead title", value: (l) => `${l.name}: ${l.website ? "website refresh" : "new website"}` },
    { header: "Organization name", value: (l) => l.name },
    { header: "Organization address", value: (l) => [l.address, l.city, l.region, l.postalCode, l.country].filter(Boolean).join(", ") || null },
    { header: "Person name", value: (l) => l.contactName ?? l.name },
    { header: "Person email", value: (l) => l.email },
    { header: "Person phone", value: (l) => l.phone ?? l.whatsapp },
    { header: "Note", value: summary },
  ],
};

/** A CSV of leads in the chosen tool's format. */
export function leadsToCrmCsv(format: CrmFormat, leads: ExportLead[]): string {
  const columns = COLUMNS[format];
  return toCsv(
    columns.map((c) => c.header),
    leads.map((lead) => columns.map((c) => c.value(lead))),
  );
}

/** "scout-leads-hubspot-2026-12-23.csv" */
export function crmCsvFilename(format: CrmFormat, now: Date): string {
  return `scout-leads-${format}-${now.toISOString().slice(0, 10)}.csv`;
}
