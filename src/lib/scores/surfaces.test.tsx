import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NoWebsiteSummary } from "@/components/leads/no-website-summary";
import { OpportunityBreakdown } from "@/components/leads/opportunity-breakdown";
import { HealthRing } from "@/components/reports/health-ring";
import { TEMPLATE_BY_ID } from "@/config/templates";
import { leadOpportunity, leadSiteNeed, opportunityParts } from "@/lib/leads/opportunity";
import { opportunityLabel } from "@/lib/score";
import { fillTemplate } from "@/lib/templates/fill";
import { templateValues } from "@/lib/templates/variables";
import { reportPdfScores } from "@/server/pdf/report-scores";
import { EL_PADRINO, NO_WEBSITE_LEAD } from "./__fixtures__/score-cases";
import { websiteHealth } from "./website-health";

// One score, one meaning, the same number everywhere: every surface that
// shows a lead's website health or Opportunity Score, fed the same lead.
const SENDER = { name: "Erin Tester", role: null, studioName: null, city: null, service: null, portfolioUrl: null, startingPrice: null, signature: null };
const listing = { rating: 4.4, reviewCount: 120, reach: "phone" as const };
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

function templatesFor(lead: { name: string; city: string; hasWebsite: boolean; health: number | null }) {
  const values = templateValues({
    lead: { name: lead.name, city: lead.city, category: "Restaurant", rating: listing.rating, reviewCount: listing.reviewCount, hasWebsite: lead.hasWebsite },
    searchedNiche: "Restaurants",
    issues: lead.hasWebsite ? [{ category: "conversion", description: "There is no clear way to book a table." }] : [],
    health: lead.health,
    reportUrl: lead.hasWebsite ? "https://tryscout.website/r/el-padrino" : null,
    sender: SENDER,
    senderAddress: null,
  });
  return { values, weakSite: fillTemplate(TEMPLATE_BY_ID.weak_site.body, values).text };
}

describe("El Padrino: website health is 85 on every surface", () => {
  const health = websiteHealth(EL_PADRINO.categoryScores);
  const siteNeed = leadSiteNeed({ hasWebsite: true, categoryScores: EL_PADRINO.categoryScores })!;
  const opportunity = leadOpportunity({ siteNeed, ...listing });

  it("computes 85 from the bars", () => {
    expect(health).toBe(EL_PADRINO.health);
  });

  it("shows 85 as website health on the lead page and report ring, green and in good shape", () => {
    const html = renderToStaticMarkup(<HealthRing score={health!} size={112} />);
    expect(text(html)).toContain("Website health 85 out of 100, in good shape");
    expect(html).toContain("stroke-success");
    expect(text(html)).not.toMatch(/Opportunity|priority/i);
  });

  it("prints 85 in the PDF", () => {
    expect(reportPdfScores(EL_PADRINO.categoryScores).health).toBe(85);
  });

  it("quotes 85 in the templates", () => {
    const { values, weakSite } = templatesFor({ name: EL_PADRINO.name, city: EL_PADRINO.city, hasWebsite: true, health });
    expect(values.website_health).toBe("85 out of 100");
    expect(weakSite).toContain("A quick audit gives the site a website health of 85 out of 100.");
  });

  it("keeps Opportunity a separate number, labelled as Opportunity, that adds up the same everywhere", () => {
    const parts = opportunityParts({ siteNeed, ...listing });
    expect(siteNeed).toBe(EL_PADRINO.websiteNeed);
    expect(parts.total).toBe(opportunity);
    expect(opportunity).not.toBe(health);
    const html = renderToStaticMarkup(
      <OpportunityBreakdown parts={parts} reach="phone" hasWebsite health={health} rating={listing.rating} reviewCount={listing.reviewCount} />,
    );
    expect(text(html)).toContain(`${opportunity} ${opportunityLabel(opportunity)}`);
    expect(text(html)).toContain("Website health 85/100");
  });
});

describe("a business with no website", () => {
  const siteNeed = leadSiteNeed({ hasWebsite: false, categoryScores: NO_WEBSITE_LEAD.categoryScores })!;
  const opportunity = leadOpportunity({ siteNeed, ...listing });

  it("has no health number, and says No website instead", () => {
    expect(websiteHealth(NO_WEBSITE_LEAD.categoryScores)).toBeNull();
    const html = text(renderToStaticMarkup(<NoWebsiteSummary score={opportunity} reviewCount={listing.reviewCount} hasSocial />));
    expect(html).toContain("Website health: No website");
    expect(html).not.toMatch(/Website health \d/);
  });

  it("keeps its Opportunity Score, labelled as Opportunity", () => {
    const html = text(renderToStaticMarkup(<NoWebsiteSummary score={opportunity} reviewCount={listing.reviewCount} hasSocial />));
    expect(html).toContain(`Opportunity Score ${opportunity} out of 100`);
    expect(html).toContain("Opportunity");
    expect(opportunityLabel(opportunity)).not.toBe("Low priority");
  });

  it("never quotes a health number in templates", () => {
    const { values, weakSite } = templatesFor({ name: NO_WEBSITE_LEAD.name, city: NO_WEBSITE_LEAD.city, hasWebsite: false, health: null });
    expect(values.website_health).toBeNull();
    expect(weakSite).not.toContain("website health");
  });
});
