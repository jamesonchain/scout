import { describe, expect, it } from "vitest";
import { REPORT_TOP_ISSUES } from "@/config/reports";
import { SAMPLES } from "@/content/samples";
import { DEMO_ISSUE_COUNT, sampleAuditDate, sampleHost, sampleReportData, sampleTheme, toDemoLead } from "./samples";

const sample = SAMPLES[0]!;

describe("sampleReportData", () => {
  it("shows the same number of issues a shared report shows", () => {
    const data = sampleReportData(sample);
    expect(data.issues.length).toBe(Math.min(REPORT_TOP_ISSUES, sample.issues.length));
    expect(data.issueCount).toBe(sample.issueCount);
    expect(new Set(data.issues.map((i) => i.id)).size).toBe(data.issues.length);
  });

  it("uses the stored images", () => {
    const data = sampleReportData(sample);
    expect(data.desktopUrl).toBe(sample.images.desktop);
    expect(data.previewStatus).toBe(sample.images.redesign ? "ready" : "failed");
  });
});

describe("sample helpers", () => {
  it("serves the logo from public files", () => {
    expect(sampleTheme(sample).logoUrl).toBe(sample.images.logo);
  });

  it("formats the host and date", () => {
    expect(sampleHost(sample)).not.toMatch(/^www\./);
    expect(sampleAuditDate(sample)).toMatch(/^[A-Z][a-z]+ \d{1,2}, \d{4}$/);
  });
});

describe("toDemoLead", () => {
  it("keeps only what the demo shows", () => {
    const lead = toDemoLead(sample);
    expect(lead.issues.length).toBeLessThanOrEqual(DEMO_ISSUE_COUNT);
    expect(lead.reportPath).toBe(`/examples/${sample.slug}`);
    expect(lead).not.toHaveProperty("business");
  });

  it("fills the recommended template, linking the sample report", () => {
    const lead = toDemoLead(sample);
    expect(lead.email.body).toContain(`/examples/${sample.slug}`);
    expect(lead.email.body).not.toMatch(/\{[a-z_]+\}/);
    expect(lead.email.subject).not.toMatch(/\{[a-z_]+\}/);
    expect(lead.email.body).toContain("Your name\nYour studio");
  });
});
