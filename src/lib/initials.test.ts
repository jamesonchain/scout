import { describe, expect, it } from "vitest";
import { initials } from "@/lib/initials";

describe("initials", () => {
  it("uses first and last name", () => expect(initials("Jane van Doe", "j@x.com")).toBe("JD"));
  it("uses two letters of a single name", () => expect(initials("cher", "c@x.com")).toBe("CH"));
  it("falls back to the email", () => expect(initials("  ", "studio@x.com")).toBe("ST"));
});
