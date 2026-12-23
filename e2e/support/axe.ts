import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** WCAG 2.2 A and AA, the level the design rules ask for. */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/**
 * Runs axe on the page and fails with a readable list of violations: rule,
 * impact and the first few offending elements with axe's own summary
 * (for contrast, the colors and the ratio found). Soft, so one run lists
 * every page's problems.
 */
export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const report = violations.map((v) => {
    const nodes = v.nodes
      .slice(0, 5)
      .map((n) => `    ${n.target.join(" ")}\n      ${(n.failureSummary ?? "").replace(/\s+/g, " ").trim()}`)
      .join("\n");
    return `${v.id} (${v.impact}, ${v.nodes.length} elements): ${v.help}\n${nodes}`;
  });
  expect.soft(report, `accessibility violations on ${page.url()}`).toEqual([]);
}
