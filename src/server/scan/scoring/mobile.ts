import type { CategoryResult, IssueDraft, ScanInput } from "../types";
import { penaltyScore } from "./weights";

const failedAudit = (input: ScanInput, id: string) => input.mobile?.failedAudits.find((a) => a.id === id);

/** Whether the site is built for phones: viewport, fixed widths, tap targets, text size. */
export function scoreMobile(input: ScanInput): CategoryResult {
  const { html } = input;
  if (!html && !input.mobile) return { score: null, issues: [] };
  const issues: IssueDraft[] = [];

  if (html && !html.viewport.present) {
    issues.push({
      code: "no_viewport_meta",
      category: "mobile",
      severity: "critical",
      title: "Not built for phones",
      description:
        "The site has no mobile viewport setting, so phones show a shrunken desktop page that visitors have to pinch and zoom to read.",
      fix: "Rebuild the pages with a responsive layout that adapts to any screen, starting with a viewport meta tag.",
    });
  } else if (html?.viewport.content && !/device-width/i.test(html.viewport.content)) {
    const width = html.viewport.content.match(/width\s*=\s*(\d+)/i)?.[1];
    issues.push({
      code: "fixed_width_layout",
      category: "mobile",
      severity: "high",
      title: "Fixed-width layout",
      description: width
        ? `The page is fixed at ${width} pixels wide, so phones shrink it instead of adapting the layout.`
        : "The page does not adapt to the screen width, so phones shrink it instead of reflowing it.",
      fix: "Use a responsive layout and set the viewport to width=device-width.",
      evidence: { viewport: html.viewport.content },
    });
  }

  const tapTargets = failedAudit(input, "target-size");
  if (tapTargets) {
    issues.push({
      code: "small_tap_targets",
      category: "mobile",
      severity: "medium",
      title: "Buttons too small to tap",
      description: "Some buttons and links are too small or too close together to tap accurately with a finger.",
      fix: "Make buttons and links at least 44 pixels tall with space between them.",
    });
  }
  const fontSize = failedAudit(input, "font-size");
  if (fontSize) {
    issues.push({
      code: "small_text",
      category: "mobile",
      severity: "medium",
      title: "Text too small on phones",
      description: "Much of the text is too small to read on a phone without zooming in.",
      fix: "Use a base font size of at least 16 pixels on mobile.",
      evidence: fontSize.displayValue ? { detail: fontSize.displayValue } : undefined,
    });
  }
  return { score: penaltyScore(issues), issues };
}
