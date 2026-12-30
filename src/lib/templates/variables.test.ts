import { describe, expect, it } from "vitest";
import {
  compactTemplateValues,
  foundOn,
  greetingFor,
  issueClause,
  nicheForTemplate,
  senderIntro,
  templateValues,
  withArticle,
  type TemplateInput,
} from "./variables";

const sender = {
  name: "Ada Lovelace",
  role: "web designer",
  studioName: "Pixel Co",
  city: "Austin",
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
    expect(values.message_offer).toBe("I made a short review of your website: https://tryscout.website/r/abc");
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

  it("offers a quick mockup, then building the site, when there is no website", () => {
    const values = templateValues({ ...base, issues: [], reportUrl: null, lead: { ...base.lead, hasWebsite: false } });
    expect(values.offer_line).toContain("quick one page mockup");
    expect(values.message_offer).toContain("quick mockup");
    expect(values.message_offer).toContain("build the site for you");
    expect(values.call_reason).toContain("couldn't find a website for");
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

describe("senderIntro", () => {
  const profile = { name: "Ada Lovelace", role: "web designer", studioName: "Pixel Co", city: "Austin" };

  it("says who the sender is the way a person would, in each tone", () => {
    expect(senderIntro(profile, "friendly", "Austin")).toBe("I'm Ada, a web designer here in Austin");
    expect(senderIntro(profile, "formal", "Austin")).toBe("My name is Ada Lovelace, a web designer here in Austin");
    expect(senderIntro(profile, "friendly", "Dallas")).toBe("I'm Ada, a web designer in Austin");
  });

  it("uses the studio when there is no role", () => {
    expect(senderIntro({ ...profile, role: null }, "friendly", null)).toBe("I'm Ada from Pixel Co in Austin");
  });

  it("falls back to “I'm [first name], a [role]” from the account name", () => {
    expect(senderIntro({ name: "James Peters", role: "web designer", studioName: null, city: null }, "friendly", "Lagos")).toBe(
      "I'm James, a web designer",
    );
  });

  it("never mentions the workspace, and says nothing without a name", () => {
    const values = templateValues({ ...base, sender: { ...sender, studioName: null } });
    expect(JSON.stringify(values)).not.toMatch(/workspace/i);
    expect(senderIntro({ ...profile, name: null }, "friendly", null)).toBeNull();
  });

  it("drops the city and surname to fit a message", () => {
    expect(senderIntro(profile, "formal", "Austin", { compact: true })).toBe("My name is Ada, a web designer");
  });

  it("says a role with the right article", () => {
    expect(withArticle("SEO specialist")).toBe("an SEO specialist");
    expect(withArticle("a web developer")).toBe("a web developer");
    expect(withArticle("illustrator")).toBe("an illustrator");
  });
});

describe("greetingFor", () => {
  it("matches the sender's local time", () => {
    expect(greetingFor(5)).toBe("Good morning");
    expect(greetingFor(11)).toBe("Good morning");
    expect(greetingFor(12)).toBe("Good afternoon");
    expect(greetingFor(17)).toBe("Good afternoon");
    expect(greetingFor(18)).toBe("Good evening");
    expect(greetingFor(23)).toBe("Good evening");
  });

  it("says hello before the clock is known and in the small hours", () => {
    expect(greetingFor(null)).toBe("Hello");
    expect(greetingFor(2)).toBe("Hello");
    expect(templateValues(base).greeting).toBe("Hello");
  });
});

describe("where the business was found", () => {
  it("names the source instead of the search", () => {
    expect(foundOn("context_dev")).toBe("on Google Maps");
    expect(foundOn("google_places")).toBe("on Google Maps");
    expect(foundOn("osm")).toBe("online");
    expect(foundOn("manual")).toBeNull();
    const values = templateValues({ ...base, lead: { ...base.lead, source: "google_places" } });
    expect(values.message_pitch).toMatch(/^I found Bright Smile Dental on Google Maps and/);
    expect(values.message_pitch).not.toContain("looking for");
  });

  it("drops the source last, when a message still runs long", () => {
    const input = { ...base, lead: { ...base.lead, source: "google_places" } };
    const [first, second] = compactTemplateValues(input, "friendly");
    expect(first!.intro).toBe("I'm Ada, a web designer");
    expect(second!.message_pitch).toMatch(/^I found Bright Smile Dental and/);
  });
});
