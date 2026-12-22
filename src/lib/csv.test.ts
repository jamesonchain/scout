import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";

describe("csvCell", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell("Smith, Jones & Co")).toBe('"Smith, Jones & Co"');
    expect(csvCell('The "Best" Bakery')).toBe('"The ""Best"" Bakery"');
    expect(csvCell("line 1\nline 2")).toBe('"line 1\nline 2"');
  });

  it("neutralises spreadsheet formulas", () => {
    expect(csvCell("=HYPERLINK(\"http://evil\")")).toBe("\"'=HYPERLINK(\"\"http://evil\"\")\"");
    expect(csvCell("+1 555 0100")).toBe("'+1 555 0100");
    expect(csvCell("@sum")).toBe("'@sum");
  });

  it("keeps numbers, including negatives, as numbers", () => {
    expect(csvCell(-4)).toBe("-4");
    expect(csvCell(82)).toBe("82");
    expect(csvCell(Number.NaN)).toBe("");
  });

  it("writes empty cells and ISO dates", () => {
    expect(csvCell(null)).toBe("");
    expect(csvCell(undefined)).toBe("");
    expect(csvCell(new Date("2026-06-15T10:00:00Z"))).toBe("2026-06-15T10:00:00.000Z");
  });
});

describe("toCsv", () => {
  it("joins rows with CRLF and ends with a newline", () => {
    expect(toCsv(["Name", "Score"], [["Acme", 70], ["B, C", null]])).toBe('Name,Score\r\nAcme,70\r\n"B, C",\r\n');
  });
});
