import { TEMPLATE_VARIABLES, type TemplateToken } from "@/config/templates";

/** The values a template is filled with. Blank and missing values are treated alike. */
export type TemplateValues = Partial<Record<TemplateToken, string | null>>;

export type FilledText = {
  text: string;
  /** Required values that were blank, so their paragraphs were left out. */
  missing: TemplateToken[];
};

const TOKEN = /\{([a-z0-9_]+)\}/g;
const KNOWN = new Map<string, boolean>(TEMPLATE_VARIABLES.map((v) => [v.token, v.optional]));

/** The value as given (a leading space can matter, as in " with strong reviews"), or null when blank. */
const valueOf = (values: TemplateValues, token: string) => {
  const value = values[token as TemplateToken];
  return value && value.trim() ? value : null;
};

/** Tidies a line after optional values vanished: no dangling separators or doubled spaces. */
function tidyLine(line: string): string {
  return line
    .replace(/[ \t]{2,}/g, " ")
    .replace(/^\s*·\s*/, "")
    .replace(/\s*·\s*$/, "")
    .replace(/\s+([.,!?])/g, "$1")
    .trimEnd();
}

/**
 * Fills a template. Optional values vanish quietly when blank (a line left
 * empty is dropped); when a required value is blank, the whole paragraph
 * around it is left out, so the text never claims something Scout doesn't
 * know. Unknown tokens stay as typed, so a typo shows in the preview.
 */
export function fillTemplate(template: string, values: TemplateValues): FilledText {
  const missing = new Set<TemplateToken>();
  const paragraphs = template.replace(/\r\n/g, "\n").split(/\n{2,}/);
  const kept: string[] = [];

  for (const paragraph of paragraphs) {
    const blankRequired = [...paragraph.matchAll(TOKEN)]
      .map((m) => m[1])
      .filter((token) => KNOWN.get(token) === false && !valueOf(values, token));
    if (blankRequired.length > 0) {
      blankRequired.forEach((token) => missing.add(token as TemplateToken));
      continue;
    }
    const lines = paragraph.split("\n").flatMap((line) => {
      const hadToken = TOKEN.test(line);
      TOKEN.lastIndex = 0;
      const filled = tidyLine(
        line.replace(TOKEN, (match, token: string) => (KNOWN.has(token) ? (valueOf(values, token) ?? "") : match)),
      );
      return hadToken && filled.trim() === "" ? [] : [filled];
    });
    if (lines.some((line) => line.trim() !== "")) kept.push(lines.join("\n"));
  }

  return { text: kept.join("\n\n").trim(), missing: [...missing] };
}

/**
 * Fills a template, then, while the text runs over the limit, tries the
 * shorter values in order (each on top of the full ones). Returns the first
 * that fits, or the shortest Scout can make.
 */
export function fillToFit(template: string, values: TemplateValues, shorter: TemplateValues[], limit: number): FilledText {
  let filled = fillTemplate(template, values);
  for (const fallback of shorter) {
    if (filled.text.length <= limit) break;
    const next = fillTemplate(template, { ...values, ...fallback });
    if (next.text.length < filled.text.length) filled = next;
  }
  return filled;
}
