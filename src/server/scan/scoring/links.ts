import type { CategoryResult, ScanInput } from "../types";
import { clampScore } from "./weights";

/** Broken internal links, from a sample of the home page's own links. */
export function scoreLinks({ links }: ScanInput): CategoryResult {
  if (!links || links.checked === 0) return { score: null, issues: [] };
  const count = links.broken.length;
  if (count === 0) return { score: 100, issues: [] };
  const share = count / links.checked;
  return {
    score: clampScore(Math.min(100 - count * 20, 100 * (1 - share))),
    issues: [
      {
        code: "broken_links",
        category: "links",
        severity: count >= 3 || share >= 0.2 ? "high" : "medium",
        title: count === 1 ? "A broken link" : `${count} broken links`,
        description: `${count} of the ${links.checked} links checked on the home page lead to missing or failing pages, which looks neglected and loses visitors.`,
        fix: "Update or remove the broken links, and redirect old page addresses to their replacements.",
        evidence: { broken: links.broken.slice(0, 5), checked: links.checked },
      },
    ],
  };
}
