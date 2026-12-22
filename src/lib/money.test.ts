import { describe, expect, it } from "vitest";
import { centsToInput, MAX_MONEY_CENTS, parseMoneyInput, sumCents } from "./money";

describe("parseMoneyInput", () => {
  it.each([
    ["1250", 125_000],
    ["1,250", 125_000],
    ["$1,250.50", 125_050],
    [" 99.9 ", 9_990],
    ["0", 0],
    ["0.05", 5],
  ])("parses %j", (input, cents) => expect(parseMoneyInput(input)).toBe(cents));

  it.each(["", "abc", "-5", "1.234", "1e3", "12.", ".5", "$", "1 000"])("rejects %j", (input) =>
    expect(parseMoneyInput(input)).toBeNull(),
  );

  it("rejects amounts over the maximum", () => {
    expect(parseMoneyInput(String(MAX_MONEY_CENTS / 100 + 1))).toBeNull();
    expect(parseMoneyInput(String(MAX_MONEY_CENTS / 100))).toBe(MAX_MONEY_CENTS);
  });
});

describe("centsToInput", () => {
  it("drops zero cents", () => expect(centsToInput(125_000)).toBe("1250"));
  it("keeps two decimals otherwise", () => expect(centsToInput(125_050)).toBe("1250.50"));
  it("round trips through the parser", () => {
    for (const cents of [0, 5, 99, 100, 123_456]) expect(parseMoneyInput(centsToInput(cents))).toBe(cents);
  });
});

describe("sumCents", () => {
  it("adds line prices", () => expect(sumCents([{ priceCents: 100 }, { priceCents: 250 }])).toBe(350));
  it("is zero for no lines", () => expect(sumCents([])).toBe(0));
});
