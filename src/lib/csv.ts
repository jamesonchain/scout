type Cell = string | number | boolean | null | undefined | Date;

/**
 * Escapes one CSV cell. Cells starting with = + - @ or a tab are prefixed
 * with an apostrophe so spreadsheets do not run them as formulas (CSV
 * injection); negative numbers stay numbers.
 */
export function csvCell(value: Cell): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Builds a CSV file (RFC 4180, CRLF line endings) from a header row and data rows. */
export function toCsv(headers: string[], rows: Cell[][]): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
