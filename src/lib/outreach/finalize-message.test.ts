import { describe, expect, it } from "vitest";
import { finalizeMessage, MESSAGE_OPT_OUT, MESSAGE_OPT_OUT_SHORT } from "./finalize-message";

const values = { reportUrl: "https://tryscout.website/r/abc123", senderName: "Ada Lee", businessName: "Lee Studio" };

describe("finalizeMessage", () => {
  it("adds the link, the sender and the opt out", () => {
    const text = finalizeMessage("Hi, I checked your website and it is slow on phones. Want the details?", values);
    expect(text).toBe(
      `Hi, I checked your website and it is slow on phones. Want the details?\nhttps://tryscout.website/r/abc123\n– Ada Lee, Lee Studio\n${MESSAGE_OPT_OUT}`,
    );
  });

  it("removes placeholders and line breaks the model left in", () => {
    const text = finalizeMessage("Hi there,\n\nSee {{report_link}} for details.\n{{sender_name}}", { ...values, reportUrl: null });
    expect(text.split("\n")[0]).toBe("Hi there, See for details.");
    expect(text).not.toContain("{{");
  });

  it("stays within 300 characters and never drops the opt out", () => {
    const text = finalizeMessage("A very long message. ".repeat(30), values);
    expect(text.length).toBeLessThanOrEqual(300);
    expect(text.endsWith(MESSAGE_OPT_OUT_SHORT)).toBe(true);
    expect(text).toContain("https://tryscout.website/r/abc123");
  });

  it("drops the business name before shortening the opt out", () => {
    const body = "x".repeat(300 - 1 - 34 - 1 - 10 - 1 - MESSAGE_OPT_OUT.length);
    const text = finalizeMessage(body, values);
    expect(text).toContain("– Ada Lee\n");
    expect(text.endsWith(MESSAGE_OPT_OUT)).toBe(true);
    expect(text.length).toBeLessThanOrEqual(300);
  });
});
