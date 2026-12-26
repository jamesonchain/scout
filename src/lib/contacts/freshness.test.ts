import { describe, expect, it } from "vitest";
import { CONTACT_RULES_AT, contactsChecked } from "./freshness";

const DAY = 24 * 60 * 60 * 1000;
const after = new Date(CONTACT_RULES_AT + DAY);

describe("contactsChecked", () => {
  it("is false before any search", () => {
    expect(contactsChecked(null, false, after)).toBe(false);
  });

  it("keeps a search that found an email or phone for 14 days", () => {
    expect(contactsChecked(new Date(after.getTime() - 13 * DAY), true, after)).toBe(true);
    expect(contactsChecked(new Date(after.getTime() - 15 * DAY), true, after)).toBe(false);
  });

  it("keeps an empty search for 3 days only", () => {
    expect(contactsChecked(after, false, new Date(after.getTime() + 2 * DAY))).toBe(true);
    expect(contactsChecked(after, false, new Date(after.getTime() + 4 * DAY))).toBe(false);
  });

  it("never trusts an empty search from before the current rules", () => {
    expect(contactsChecked(new Date(CONTACT_RULES_AT - 60_000), false, new Date(CONTACT_RULES_AT + 60_000))).toBe(false);
  });
});
