/**
 * Reduces a scraped page's markdown to readable text for a prompt: images,
 * link targets, tables rules and repeated whitespace are removed, then the
 * result is cut at a line boundary under `maxChars`.
 */
export function prepareSiteText(markdown: string, maxChars = 6000): string {
  const text = markdown
    // Images: ![alt](src) → nothing.
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    // Links: [label](href) → label.
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    // Bare URLs.
    .replace(/https?:\/\/\S+/g, "")
    // Table separators and horizontal rules.
    .replace(/^\s*\|?[\s:|-]{3,}\|?\s*$/gm, "")
    .replace(/^\s*([-*_])\s*(\1\s*){2,}$/gm, "")
    // HTML tags left in the markdown.
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ")
    .split("\n")
    .map((line) => line.trim())
    .filter((line, i, lines) => line.length > 0 && line !== lines[i - 1])
    .join("\n");

  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars);
  const lastBreak = cut.lastIndexOf("\n");
  return lastBreak > maxChars * 0.5 ? cut.slice(0, lastBreak) : cut;
}
