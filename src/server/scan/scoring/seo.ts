import type { CategoryResult, IssueDraft, ScanInput } from "../types";
import { blend, penaltyScore } from "./weights";

/** schema.org types that describe a local business or one of its subtypes. */
const LOCAL_BUSINESS_TYPE =
  /LocalBusiness|Business|Store|Restaurant|Dentist|Physician|Clinic|Contractor|Plumber|Electrician|Roofing|Locksmith|Salon|Spa|Shop|Agency|Attorney|Lawyer|Office|Service|Cafe|Bakery|Bar|Hotel|Gym|Center|Dealer|Repair|Mover|Veterinary|Optician|Pharmacy|Florist|Notary|Accounting|Insurance|RealEstate/i;

/** Search basics a local business needs to be found on Google. */
export function scoreSeo(input: ScanInput): CategoryResult {
  const { html } = input;
  const lighthouse = input.mobile?.scores.seo ?? input.desktop?.scores.seo ?? null;
  if (!html && lighthouse === null) return { score: null, issues: [] };
  const issues: IssueDraft[] = [];
  const failed = (id: string) => input.mobile?.failedAudits.find((a) => a.id === id);

  if (html?.robotsNoindex || failed("is-crawlable")) {
    issues.push({
      code: "noindex",
      category: "seo",
      severity: "critical",
      title: "Hidden from Google",
      description: "The page tells search engines not to list it, so it cannot appear in search results at all.",
      fix: "Remove the noindex robots tag (often a leftover \"discourage search engines\" setting).",
    });
  }
  if (failed("http-status-code")) {
    issues.push({
      code: "error_status",
      category: "seo",
      severity: "high",
      title: "Home page returns an error",
      description: "The home page responds with an error status code, which tells Google the page is broken.",
      fix: "Fix the server configuration so the home page returns a normal 200 response.",
    });
  }
  if (html) {
    const title = html.title ?? "";
    if (!title) {
      issues.push({
        code: "missing_title",
        category: "seo",
        severity: "high",
        title: "No page title",
        description: "The page has no title, which is the blue headline Google shows in search results.",
        fix: "Add a title with the business name, main service and city, under 60 characters.",
      });
    } else if (title.length < 15) {
      issues.push({
        code: "short_title",
        category: "seo",
        severity: "low",
        title: "Page title says too little",
        description: `The title is just "${title}", which misses the service and city people search for.`,
        fix: "Expand the title to include the main service and city, for example \"Roof Repair in Denver | Business Name\".",
        evidence: { title },
      });
    } else if (title.length > 65) {
      issues.push({
        code: "long_title",
        category: "seo",
        severity: "low",
        title: "Page title gets cut off",
        description: `The title is ${title.length} characters, so Google cuts it off in search results.`,
        fix: "Shorten the title to under 60 characters with the most important words first.",
        evidence: { title },
      });
    }
    if (!html.metaDescription) {
      issues.push({
        code: "missing_meta_description",
        category: "seo",
        severity: "medium",
        title: "No search description",
        description: "The page has no meta description, so Google picks random text from the page to show under the title.",
        fix: "Write a 140–160 character description that says what the business does, where, and why to choose it.",
      });
    }
    if (html.h1Count === 0) {
      issues.push({
        code: "missing_h1",
        category: "seo",
        severity: "medium",
        title: "No main heading",
        description: "The page has no main heading (H1), which helps Google understand what the page is about.",
        fix: "Add one clear H1 heading near the top that names the main service and area.",
      });
    } else if (html.h1Count > 1) {
      issues.push({
        code: "multiple_h1",
        category: "seo",
        severity: "low",
        title: "Several main headings",
        description: `The page has ${html.h1Count} main headings (H1), which blurs what the page is about.`,
        fix: "Keep one H1 for the main topic and turn the others into H2 subheadings.",
        evidence: { h1Count: html.h1Count },
      });
    }
    if (!html.structuredDataTypes.some((t) => LOCAL_BUSINESS_TYPE.test(t))) {
      issues.push({
        code: "no_local_business_schema",
        category: "seo",
        severity: "low",
        title: "No business details for Google",
        description:
          "The site does not describe the business in the structured format Google reads for hours, address, phone and reviews.",
        fix: "Add LocalBusiness structured data (JSON-LD) with the name, address, phone, hours and service area.",
      });
    }
  }
  if (failed("link-text")) {
    issues.push({
      code: "vague_link_text",
      category: "seo",
      severity: "low",
      title: "Vague link text",
      description: "Some links say things like \"click here\" or \"read more\", which tells Google nothing about the page they point to.",
      fix: "Use descriptive link text, such as \"see our roof repair prices\".",
    });
  }
  return { score: html ? blend(lighthouse, penaltyScore(issues)) : (lighthouse as number), issues };
}
