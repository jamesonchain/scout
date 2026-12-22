import { PITCH_ISSUE_COUNT } from "@/config/outreach";
import type { ServiceId } from "@/config/onboarding";

type Severity = "critical" | "high" | "medium" | "low";
type Category = "speed" | "mobile" | "seo" | "accessibility" | "security" | "links" | "design" | "conversion" | "trust";

export type PitchIssue = {
  code: string;
  category: Category;
  severity: Severity;
  title: string;
  description: string;
  fix: string;
};

const SEVERITY_RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

/** Categories each service can fix, so a pitch leads with work the sender actually sells. */
const SERVICE_FOCUS: Record<ServiceId, Category[]> = {
  web_design: ["design", "mobile", "conversion", "trust"],
  seo: ["seo", "speed", "mobile", "links"],
  web_development: ["speed", "conversion", "security", "links", "mobile"],
  marketing: ["conversion", "seo", "design", "trust", "mobile"],
};

/**
 * The issues worth naming in a cold email: worst first, then those the
 * sender's service fixes, at most one per category so the email covers
 * different problems instead of three flavours of the same one. Low
 * severity issues are used only when nothing more serious was found.
 */
export function pickPitchIssues<T extends PitchIssue>(
  issues: T[],
  service: ServiceId | null,
  count: number = PITCH_ISSUE_COUNT,
): T[] {
  const focus = service ? SERVICE_FOCUS[service] : [];
  const relevance = (issue: PitchIssue) => (focus.includes(issue.category) ? 0 : 1);

  const sorted = [...issues].sort(
    (a, b) =>
      SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
      relevance(a) - relevance(b) ||
      a.title.localeCompare(b.title),
  );
  const serious = sorted.filter((issue) => issue.severity !== "low");
  const pool = serious.length > 0 ? serious : sorted;

  const picked: T[] = [];
  const categories = new Set<Category>();
  for (const issue of pool) {
    if (picked.length >= count) break;
    if (categories.has(issue.category)) continue;
    categories.add(issue.category);
    picked.push(issue);
  }
  // Too few distinct categories: fill with the next most serious issues.
  for (const issue of pool) {
    if (picked.length >= count) break;
    if (!picked.includes(issue)) picked.push(issue);
  }
  return picked;
}
