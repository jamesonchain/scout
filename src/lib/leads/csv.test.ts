import { describe, expect, it } from "vitest";
import { leadsCsvFilename, leadsToCsv } from "./csv";
import type { LeadRow } from "./types";

const lead: LeadRow = {
  id: "lead_1",
  name: "Smith, Jones & Co",
  domain: "smithjones.com",
  website: "https://smithjones.com",
  category: "Accountant",
  city: "Leeds",
  region: null,
  rating: 4.2,
  reviewCount: 17,
  phone: "+441130000000",
  email: "hi@smithjones.com",
  countryCode: "GB",
  distanceKm: 1.4,
  hasEmail: true,
  hasPhone: true,
  hasSocial: false,
  contactFound: true,
  opportunityScore: 64,
  scanStatus: "completed",
  searchId: "srch_1",
  searchLabel: "Accountants in Leeds",
  createdAt: "2026-06-15T08:30:00.000Z",
  unlocked: true,
};

describe("leadsToCsv", () => {
  it("writes a header and one row per lead", () => {
    const lines = leadsToCsv([lead]).trim().split("\r\n");
    expect(lines[0]).toBe("Business,Website,Opportunity Score,Category,City,Region,Rating,Reviews,Phone,Email,Found by,Added");
    expect(lines[1]).toBe(
      '"Smith, Jones & Co",https://smithjones.com,64,Accountant,Leeds,,4.2,17,\'+441130000000,hi@smithjones.com,Accountants in Leeds,2026-06-15',
    );
  });

  it("leaves the score blank until the scan completes", () => {
    const line = leadsToCsv([{ ...lead, scanStatus: "running" }]).split("\r\n")[1];
    expect(line.split(",")[3]).toBe("");
  });
});

describe("leadsCsvFilename", () => {
  it("dates the file", () => {
    expect(leadsCsvFilename(new Date("2026-06-15T23:00:00Z"))).toBe("scout-leads-2026-06-15.csv");
  });
});
