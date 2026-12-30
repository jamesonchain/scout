import { describe, expect, it } from "vitest";
import { PLANS, getPlan } from "@/config/plans";
import { planPriceParts } from "@/lib/pricing";
import { GUIDE_FAQ, GUIDE_SECTIONS, GUIDE_STEPS, guideSection, TOUR_SECTION_IDS } from "./guide";

const text = (id: string) => guideSection(id).body.join(" ");

describe("guide", () => {
  it("has one section per id and a step for each part of the journey", () => {
    const ids = GUIDE_SECTIONS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(GUIDE_STEPS.map((s) => s.label)).toEqual(["Search", "Scan", "Contact", "Pitch", "Track", "Win"]);
    for (const step of GUIDE_STEPS) expect(ids).toContain(step.section);
  });

  it("covers every part of Scout the guide promises", () => {
    const ids = GUIDE_SECTIONS.map((s) => s.id);
    for (const id of ["dashboard", "searches", "leads", "scan", "score", "contacts", "reports", "templates", "outreach-log", "pipeline", "proposals", "credits", "notifications", "team", "white-label", "settings"]) {
      expect(ids).toContain(id);
    }
  });

  it("quotes every plan's price and leads from the plans config", () => {
    for (const id of ["starter", "pro_monthly", "pro_yearly", "agency", "topup"] as const) {
      expect(text("credits")).toContain(planPriceParts(getPlan(id)).amount);
    }
    expect(text("credits")).toContain(`${getPlan("trial").credits} leads`);
  });

  it("names the plans that include proposals, white label and seats", () => {
    const withProposals = new Set(PLANS.filter((p) => p.features.proposals).map((p) => p.name.replace(/ \(yearly\)$/, "")));
    expect([...withProposals].sort()).toEqual(["Agency", "Pro"]);
    expect(text("proposals")).toContain("Pro and Agency");
    const withWhiteLabel = new Set(PLANS.filter((p) => p.features.whiteLabel).map((p) => p.name.replace(/ \(yearly\)$/, "")));
    expect([...withWhiteLabel].sort()).toEqual(["Agency", "Pro"]);
    expect(text("white-label")).toContain("Pro and Agency");
    expect(text("team")).toContain(`${getPlan("agency").seats} seats`);
  });

  it("names every pipeline stage", () => {
    expect(text("pipeline")).toContain("New, Contacted, Replied, Meeting, Proposal, Won and Lost");
  });

  it("explains the outreach channel order and that chains are hidden and free", () => {
    expect(text("templates")).toContain("WhatsApp when the business publishes it, email, a phone call, an Instagram or Facebook message, the contact form, then a visit in person");
    expect(text("templates")).toContain("with no email there is no Email tab");
    expect(text("searches")).toContain("Show chains");
    expect(text("credits")).toContain("a branch of a chain or franchise");
  });

  it("answers the questions people ask before paying", () => {
    expect(GUIDE_FAQ.map((f) => f.question)).toEqual([
      "Where does Scout's data come from?",
      "Is it okay to contact these businesses?",
      "What uses a credit?",
      "Can I get a refund?",
      "Can I cancel anytime?",
    ]);
  });

  it("tours Searches, Leads, Scan, Templates and Pipeline", () => {
    expect(TOUR_SECTION_IDS.map((id) => guideSection(id).title)).toEqual(["Searches", "Leads", "Scan", "Templates and outreach", "Pipeline"]);
  });

  it("throws for an unknown section", () => {
    expect(() => guideSection("nope")).toThrow("Unknown guide section");
  });
});
