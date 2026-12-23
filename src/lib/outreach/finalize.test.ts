import { describe, expect, it } from "vitest";
import { finalizeDraftBody, OPT_OUT_LINE } from "./finalize";

const values = { reportUrl: "https://scout.example/r/rileys-roofing-abc123def456", senderName: "Erin Lee" };

describe("finalizeDraftBody", () => {
  it("fills the report link and the sender name", () => {
    const out = finalizeDraftBody("Hi there,\n\nSee {{report_link}}\n\nBest,\n{{sender_name}}", values);
    expect(out).toContain(values.reportUrl);
    expect(out).toContain("Best,\nErin Lee");
    expect(out).not.toContain("{{");
  });

  it("accepts spaced and bracketed placeholder variants", () => {
    const out = finalizeDraftBody("Look: {{ report link }}\n\nThanks,\n[Your Name]", values);
    expect(out).toContain(`Look: ${values.reportUrl}`);
    expect(out).toContain("Thanks,\nErin Lee");
  });

  it("adds the report link before the sign-off when the model left it out", () => {
    const out = finalizeDraftBody("Hi there,\n\nYour site is slow.\n\nBest,\n{{sender_name}}", values);
    expect(out).toBe(
      `Hi there,\n\nYour site is slow.\n\nHere's the full audit: ${values.reportUrl}\n\nBest,\nErin Lee\n\n${OPT_OUT_LINE}`,
    );
  });

  it("adds the report link at the end when there is no sign-off", () => {
    const out = finalizeDraftBody("Your site is slow.", values);
    expect(out.startsWith(`Your site is slow.\n\nHere's the full audit: ${values.reportUrl}`)).toBe(true);
  });

  it("does not add a second link when the url is already written out", () => {
    const out = finalizeDraftBody(`See ${values.reportUrl}\n\n{{sender_name}}`, values);
    expect(out.split(values.reportUrl)).toHaveLength(2);
  });

  it("signs the email when the model forgot to", () => {
    const out = finalizeDraftBody("See {{report_link}}", values);
    expect(out).toContain(`${values.reportUrl}\n\nErin Lee`);
  });

  it("replaces a placeholder greeting with a plain one", () => {
    const out = finalizeDraftBody("Hi {{first_name}},\n\n{{report_link}}\n\n{{sender_name}}", values);
    expect(out.startsWith("Hi there,")).toBe(true);
  });

  it("removes unknown placeholders", () => {
    const out = finalizeDraftBody("Thanks for {{something}} reading.\n{{report_link}}\n{{sender_name}}", values);
    expect(out).toContain("Thanks for reading.");
  });

  it("drops a subject line the model put in the body", () => {
    const out = finalizeDraftBody("Subject: Hello\n\nHi there,\n{{report_link}}\n{{sender_name}}", values);
    expect(out.startsWith("Hi there,")).toBe(true);
  });

  it("tidies line endings, trailing spaces and blank lines", () => {
    const out = finalizeDraftBody("Hi there,  \r\n\r\n\r\n\r\nLine {{report_link}}\r\n{{sender_name}}", values);
    expect(out).toBe(`Hi there,\n\nLine ${values.reportUrl}\nErin Lee\n\n${OPT_OUT_LINE}`);
  });

  it("always ends with the opt-out line", () => {
    expect(finalizeDraftBody("{{report_link}} {{sender_name}}", values).endsWith(OPT_OUT_LINE)).toBe(true);
  });

  it("adds the sender's business and postal address under the name", () => {
    const out = finalizeDraftBody("Hi there,\n{{report_link}}\n\nBest,\n{{sender_name}}", {
      ...values,
      businessName: "Pixel Studio",
      address: "12 Mill Lane\nLeeds LS1 4AB\n",
    });
    expect(out).toBe(`Hi there,\n${values.reportUrl}\n\nBest,\nErin Lee\nPixel Studio\n12 Mill Lane\nLeeds LS1 4AB\n\n${OPT_OUT_LINE}`);
  });

  it("leaves the business name out when it is the sender's own name", () => {
    const out = finalizeDraftBody("{{report_link}}\n{{sender_name}}", { ...values, businessName: "Erin Lee", address: null });
    expect(out.endsWith(`Erin Lee\n\n${OPT_OUT_LINE}`)).toBe(true);
  });

  it("drops the report link line when there is no report", () => {
    const out = finalizeDraftBody("Hi there,\n\nSee it here:\n{{report_link}}\n\nBest,\n{{sender_name}}", { ...values, reportUrl: null });
    expect(out).not.toMatch(/report|\{\{/i);
    expect(out).not.toContain("Here's the full audit");
    expect(out.endsWith(`Erin Lee\n\n${OPT_OUT_LINE}`)).toBe(true);
  });
});

