import { describe, expect, it } from "vitest";
import { crmCsvFilename, type ExportLead, isCrmFormat, leadsToCrmCsv, splitName } from "./crm-export";

const lead: ExportLead = {
  name: "Headrow Dental Leeds",
  website: "https://www.headrowdental.com/",
  domain: "headrowdental.com",
  category: "Dentist",
  address: "5 The Headrow",
  city: "Leeds",
  region: "West Yorkshire",
  postalCode: "LS1 6PU",
  country: "United Kingdom",
  phone: "+441135199605",
  email: "mail@headrowdental.com",
  whatsapp: null,
  instagram: null,
  facebook: "https://www.facebook.com/headrowdental",
  linkedin: null,
  contactName: "Dr Aman Bharti",
  contactRole: "Principal Dentist",
  opportunityScore: 64,
  topIssues: ["Slow on phones", "No online booking"],
  reportUrl: "https://tryscout.website/r/headrow-abc",
  foundBy: "Dentists in Leeds, UK",
};
const noSite: ExportLead = { ...lead, name: "Bloom Salon", website: null, domain: null, email: null, contactName: null, contactRole: null, topIssues: [], reportUrl: null, opportunityScore: 95 };

const rows = (csv: string) => csv.trimEnd().split("\r\n");

describe("leadsToCrmCsv", () => {
  it("gives Google Sheets every column, saying when there is no website", () => {
    const [header, first, second] = rows(leadsToCrmCsv("sheets", [lead, noSite]));
    expect(header).toBe(
      "Business,Website,Opportunity Score,Top issues,Report link,Email,Phone,WhatsApp,Contact name,Contact role,Instagram,Facebook,LinkedIn,Category,Address,City,Region,Postal code,Country,Found by",
    );
    expect(first).toContain("Slow on phones; No online booking");
    expect(first).toContain("https://tryscout.website/r/headrow-abc");
    expect(second?.startsWith("Bloom Salon,No website,95,")).toBe(true);
  });

  it("names HubSpot's columns the way its importer maps them", () => {
    const [header, first] = rows(leadsToCrmCsv("hubspot", [lead]));
    expect(header?.split(",").slice(0, 3)).toEqual(["Company name", "Company Domain Name", "Website URL"]);
    expect(header).toContain("First Name,Last Name,Job Title");
    expect(first).toContain("Aman,Bharti,Principal Dentist");
    expect(first).toContain("Opportunity Score 64/100. Top issues: Slow on phones; No online booking. Audit: https://tryscout.website/r/headrow-abc");
  });

  it("builds Pipedrive leads with an organization and a person", () => {
    const [header, first, second] = rows(leadsToCrmCsv("pipedrive", [lead, noSite]));
    expect(header).toBe("Lead title,Organization name,Organization address,Person name,Person email,Person phone,Note");
    expect(first).toContain('Headrow Dental Leeds: website refresh,Headrow Dental Leeds,"5 The Headrow, Leeds, West Yorkshire, LS1 6PU, United Kingdom",Dr Aman Bharti');
    expect(second).toContain("Bloom Salon: new website");
    expect(second).toContain("No website. Opportunity Score 95/100.");
  });
});

describe("helpers", () => {
  it("splits names without titles", () => {
    expect(splitName("Dr Aman Bharti")).toEqual(["Aman", "Bharti"]);
    expect(splitName("Ada")).toEqual(["Ada", ""]);
    expect(splitName(null)).toEqual(["", ""]);
  });

  it("knows its formats and names files", () => {
    expect(isCrmFormat("hubspot")).toBe(true);
    expect(isCrmFormat("salesforce")).toBe(false);
    expect(isCrmFormat(null)).toBe(false);
    expect(crmCsvFilename("pipedrive", new Date("2026-12-23T10:00:00Z"))).toBe("scout-leads-pipedrive-2026-12-23.csv");
  });
});
