import { describe, expect, it } from "vitest";
import { issueClause, nicheForTemplate, templateValues, type TemplateInput } from "./variables";

const sender = {
  name: "Ada Lovelace",
  studioName: "Pixel Co",
  service: "build simple, fast websites for local businesses",
  portfolioUrl: "https://pixel.co",
  startingPrice: "$800",
  signature: null,
};

const base: TemplateInput = {
  lead: { name: "Bright Smile Dental", city: "Austin", category: "Dentist", rating: 4.8, reviewCount: 120, hasWebsite: true },
  searchedNiche: "dentist",
  issues: [
    { category: "conversion", description: "Phone visitors cannot tap to call, so they have to copy the number. Many give up." },
    { category: "seo", description: "The page has no meta description, so Google picks random text." },
    { category: "speed", description: "The home page downloads 3.5 MB, which is slow on mobile data." },
  ],
  reportUrl: "https://tryscout.website/r/abc",
  sender,
  senderAddress: "1 Main St, Austin",
};

describe("nicheForTemplate", () => {
  it("uses the catalog label, plural and lowercase", () => {
    expect(nicheForTemplate("dentist", null)).toBe("dentists");
    expect(nicheForTemplate("Hair salons", null)).toBe("hair salons");
    expect(nicheForTemplate("landscaping", null)).toBe("landscapers");
  });

  it("keeps acronyms and falls back to the category or free text", () => {
    expect(nicheForTemplate("HVAC", null)).toBe("HVAC");
    expect(nicheForTemplate(null, "Wedding planner")).toBe("wedding planner");
    expect(nicheForTemplate(" ", null)).toBeNull();
  });
});

describe("issueClause", () => {
  it("takes the first sentence, lowercased, without the period", () => {
    expect(issueClause("The page has no heading. It helps Google.")).toBe("the page has no heading");
  });

  it("keeps a leading acronym", () => {
    expect(issueClause("SSL is missing on the site.")).toBe("SSL is missing on the site");
  });
});

describe("templateValues", () => {
  it("fills the lead, the issues and the sender", () => {
    const values = templateValues(base);
    expect(values.business).toBe("Bright Smile Dental");
    expect(values.niche).toBe("dentists");
    expect(values.issue_1).toBe("phone visitors cannot tap to call, so they have to copy the number");
    expect(values.issue_2).toBe("the page has no meta description, so Google picks random text");
    expect(values.with_reviews).toBe(" with strong reviews");
    expect(values.price_sentence).toBe("Projects like this usually cost $800.");
    expect(values.sender_address).toBe("1 Main St, Austin");
    expect(values.offer_line).toContain("https://tryscout.website/r/abc");
    expect(values.message_offer).toBe("I made a free review of your website: https://tryscout.website/r/abc");
  });

  it("picks the best issue for the mobile and Google templates", () => {
    const values = templateValues(base);
    expect(values.mobile_issue).toBe("the home page downloads 3.5 MB, which is slow on mobile data");
    expect(values.google_issue).toBe("the page has no meta description, so Google picks random text");
  });

  it("falls back to the top issue when no issue fits the category", () => {
    const values = templateValues({ ...base, issues: [base.issues[0]!] });
    expect(values.mobile_issue).toBe(values.issue_1);
    expect(values.google_issue).toBe(values.issue_1);
    expect(values.issue_2).toBeNull();
  });

  it("only mentions strong reviews when the listing has them", () => {
    expect(templateValues({ ...base, lead: { ...base.lead, reviewCount: 4 } }).with_reviews).toBeNull();
    expect(templateValues({ ...base, lead: { ...base.lead, rating: 3.9 } }).with_reviews).toBeNull();
  });

  it("offers a mock up when there is no website", () => {
    const values = templateValues({ ...base, issues: [], reportUrl: null, lead: { ...base.lead, hasWebsite: false } });
    expect(values.offer_line).toContain("mock up");
    expect(values.message_offer).toContain("mock up");
    expect(values.call_offer).toContain("doesn't have a website yet");
    expect(values.call_offer).toContain("I build simple, fast websites");
    expect(values.issue_1).toBeNull();
  });

  it("says “your area” and “local businesses” when the listing has no city or niche", () => {
    const values = templateValues({ ...base, searchedNiche: null, lead: { ...base.lead, city: null, category: null } });
    expect(values.city).toBe("your area");
    expect(values.niche).toBe("local businesses");
  });

  it("falls back to a plain description of the work when the sender hasn't said", () => {
    const values = templateValues({ ...base, sender: { ...sender, service: null } });
    expect(values.service).toBe("help local businesses with their websites");
  });

  it("never invents a report link", () => {
    const values = templateValues({ ...base, reportUrl: null });
    expect(values.report_link).toBeNull();
    expect(values.offer_line).not.toContain("http");
    expect(values.message_offer).not.toContain("http");
  });
});
