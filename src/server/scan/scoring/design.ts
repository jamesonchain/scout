import { compareVersions } from "../html/jquery";
import type { CategoryResult, IssueDraft, ScanInput } from "../types";
import { penaltyScore } from "./weights";

/** Points lost when there is no viewport: the issue itself is reported under mobile. */
const NO_VIEWPORT_PENALTY = 25;

/**
 * Signs the site was built years ago and not kept up: old jQuery, table
 * layouts, a stale copyright year, Flash, deprecated markup.
 */
export function scoreDesign({ html, now }: ScanInput): CategoryResult {
  if (!html) return { score: null, issues: [] };
  const issues: IssueDraft[] = [];
  const year = now.getUTCFullYear();

  if (html.usesFlash) {
    issues.push({
      code: "uses_flash",
      category: "design",
      severity: "critical",
      title: "Uses Flash",
      description: "Part of the site is built in Flash, which no browser has run since 2021, so visitors see an empty box.",
      fix: "Replace the Flash content with images, video or HTML.",
    });
  }
  if (html.layoutTables > 0) {
    issues.push({
      code: "table_layout",
      category: "design",
      severity: "high",
      title: "Built with table layouts",
      description: "The page layout is built from tables, a technique from the early 2000s that cannot adapt to phones.",
      fix: "Rebuild the layout with modern CSS (flexbox or grid) so it reflows on any screen.",
      evidence: { layoutTables: html.layoutTables },
    });
  }
  if (html.copyrightYear !== null && html.copyrightYear <= year - 2) {
    const age = year - html.copyrightYear;
    issues.push({
      code: "stale_copyright",
      category: "design",
      severity: age >= 5 ? "high" : "medium",
      title: `Footer says © ${html.copyrightYear}`,
      description: `The copyright notice is ${age} years old, which tells visitors the site has not been looked after.`,
      fix: "Update the footer year, ideally so it updates automatically, and refresh outdated content.",
      evidence: { copyrightYear: html.copyrightYear },
    });
  }
  const jquery = html.jquery.version;
  if (jquery && compareVersions(jquery, "3.0") < 0) {
    issues.push({
      code: "outdated_jquery",
      category: "design",
      severity: compareVersions(jquery, "1.9") < 0 ? "high" : "medium",
      title: `Runs jQuery ${jquery}`,
      description: `The site uses jQuery ${jquery}, a version that stopped getting fixes years ago and has known security flaws.`,
      fix: "Update jQuery to version 3 or remove it, and test the plugins that depend on it.",
      evidence: { version: jquery },
    });
  }
  if (html.legacyMarkup.length > 0) {
    issues.push({
      code: "legacy_markup",
      category: "design",
      severity: "medium",
      title: "Outdated page code",
      description: `The page uses long-deprecated HTML (${html.legacyMarkup.slice(0, 4).join(", ")}), a sign it was built by hand many years ago.`,
      fix: "Move the styling into CSS as part of a redesign.",
      evidence: { markup: html.legacyMarkup },
    });
  }
  if (html.ieConditionalComments) {
    issues.push({
      code: "internet_explorer_code",
      category: "design",
      severity: "low",
      title: "Code for Internet Explorer",
      description: "The page still carries workarounds for Internet Explorer, which Microsoft retired in 2022.",
      fix: "Remove the Internet Explorer workarounds and the scripts they load.",
    });
  }
  if (!html.hasDoctypeHtml5) {
    issues.push({
      code: "old_doctype",
      category: "design",
      severity: "low",
      title: "Old HTML standard",
      description: "The page is written to an HTML standard from before 2014.",
      fix: "Update the page to HTML5, starting with <!doctype html>.",
    });
  }
  return { score: penaltyScore(issues, html.viewport.present ? 0 : NO_VIEWPORT_PENALTY), issues };
}
