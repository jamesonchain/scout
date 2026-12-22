import type { CategoryResult, IssueDraft, ScanInput } from "../types";
import { blend, penaltyScore } from "./weights";

/** Accessibility basics: alt text, contrast, labels, language, zoom. */
export function scoreAccessibility(input: ScanInput): CategoryResult {
  const { html } = input;
  const lighthouse = input.mobile?.scores.accessibility ?? null;
  if (!html && lighthouse === null) return { score: null, issues: [] };
  const issues: IssueDraft[] = [];
  const failed = (id: string) => input.mobile?.failedAudits.find((a) => a.id === id);

  const { total, missingAlt } = html?.images ?? { total: 0, missingAlt: 0 };
  if (missingAlt > 0 || (!html && failed("image-alt"))) {
    const most = total > 0 && missingAlt / total >= 0.5;
    issues.push({
      code: "missing_alt_text",
      category: "accessibility",
      severity: most && missingAlt >= 3 ? "high" : missingAlt >= 3 || !html ? "medium" : "low",
      title: "Images without descriptions",
      description: html
        ? `${missingAlt} of ${total} images have no alt text, so screen readers and Google cannot tell what they show.`
        : "Some images have no alt text, so screen readers and Google cannot tell what they show.",
      fix: "Add a short description to every meaningful image, for example \"Technician repairing a furnace\".",
      evidence: html ? { missingAlt, total } : undefined,
    });
  }
  if (failed("color-contrast")) {
    issues.push({
      code: "low_contrast",
      category: "accessibility",
      severity: "medium",
      title: "Text hard to read",
      description: "Some text does not stand out enough from its background, which makes it hard to read in sunlight or with weaker eyesight.",
      fix: "Darken light grey text and avoid text over busy images, aiming for a contrast ratio of at least 4.5:1.",
    });
  }
  if (failed("label")) {
    issues.push({
      code: "unlabeled_fields",
      category: "accessibility",
      severity: "medium",
      title: "Form fields without labels",
      description: "Some form fields have no label, so screen reader users cannot tell what to type.",
      fix: "Give every form field a visible label connected to it.",
    });
  }
  if (failed("button-name")) {
    issues.push({
      code: "unnamed_buttons",
      category: "accessibility",
      severity: "low",
      title: "Buttons without names",
      description: "Some buttons are icons with no text, so screen readers announce them as just \"button\".",
      fix: "Add an accessible name to icon buttons, such as aria-label=\"Open menu\".",
    });
  }
  if (html?.viewport.blocksZoom) {
    issues.push({
      code: "zoom_disabled",
      category: "accessibility",
      severity: "medium",
      title: "Zoom is disabled",
      description: "The site stops visitors from pinching to zoom, which locks out anyone who needs larger text.",
      fix: "Remove user-scalable=no and maximum-scale=1 from the viewport tag.",
      evidence: { viewport: html.viewport.content },
    });
  }
  if (html && !html.lang) {
    issues.push({
      code: "missing_lang",
      category: "accessibility",
      severity: "low",
      title: "Page language not set",
      description: "The page does not declare its language, so screen readers may read it with the wrong pronunciation.",
      fix: "Add the language to the html tag, for example lang=\"en\".",
    });
  }
  return { score: html ? blend(lighthouse, penaltyScore(issues)) : (lighthouse as number), issues };
}
