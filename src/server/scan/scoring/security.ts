import type { CategoryResult, IssueDraft, ScanInput } from "../types";
import { clampScore } from "./weights";

/** HTTPS with a valid certificate, redirects from http, and no insecure assets. */
export function scoreSecurity({ security, html }: ScanInput): CategoryResult {
  if (!security) return { score: null, issues: [] };
  if (!security.https) {
    return {
      score: 0,
      issues: [
        {
          code: "no_https",
          category: "security",
          severity: "critical",
          title: "Marked \"Not secure\"",
          description:
            "The site does not load over a working HTTPS connection, so browsers warn visitors that it is not secure, and Google ranks it lower.",
          fix: "Install a free SSL certificate (most hosts offer Let's Encrypt in one click) and redirect all pages to https.",
          evidence: security.error ? { error: security.error } : undefined,
        },
      ],
    };
  }
  const issues: IssueDraft[] = [];
  let score = 100;
  if (security.redirectsToHttps === false) {
    score -= 40;
    issues.push({
      code: "http_not_redirected",
      category: "security",
      severity: "high",
      title: "Insecure address still works",
      description: "Typing the address without https opens an insecure copy of the site instead of sending visitors to the secure one.",
      fix: "Add a permanent (301) redirect from http:// to https:// for every page.",
    });
  }
  if (html && html.mixedContent.length > 0) {
    score -= 20;
    issues.push({
      code: "mixed_content",
      category: "security",
      severity: "medium",
      title: "Insecure images or scripts",
      description: `The secure page loads ${html.mixedContent.length === 1 ? "a file" : `${html.mixedContent.length} files`} over plain http, which can break the padlock or block the file.`,
      fix: "Change the links to these files to https.",
      evidence: { urls: html.mixedContent.slice(0, 5) },
    });
  }
  return { score: clampScore(score), issues };
}
