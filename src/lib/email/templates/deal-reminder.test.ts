import { describe, expect, it } from "vitest";
import { dealReminderEmail } from "./deal-reminder";

const item = {
  dealTitle: "Riley's Roofing & Co",
  nextStep: "Call about the <audit>",
  due: "Today",
  leadUrl: "https://scout.test/leads/lead_1",
};

describe("dealReminderEmail", () => {
  it("names a single deal in the subject", () => {
    expect(dealReminderEmail({ items: [item], pipelineUrl: "https://scout.test/pipeline" }).subject).toBe(
      "Next step due: Riley's Roofing & Co",
    );
  });

  it("counts several deals in the subject", () => {
    const email = dealReminderEmail({ items: [item, { ...item, due: "Overdue since Dec 20" }], pipelineUrl: "x" });
    expect(email.subject).toBe("2 next steps due on your pipeline");
    expect(email.text).toContain("Overdue since Dec 20");
  });

  it("escapes deal text in HTML", () => {
    const { html } = dealReminderEmail({ items: [item], pipelineUrl: "https://scout.test/pipeline" });
    expect(html).toContain("Riley&#39;s Roofing &amp; Co");
    expect(html).toContain("Call about the &lt;audit&gt;");
  });

  it("links each lead and the pipeline", () => {
    const email = dealReminderEmail({ items: [item], pipelineUrl: "https://scout.test/pipeline" });
    for (const body of [email.html, email.text]) {
      expect(body).toContain("https://scout.test/leads/lead_1");
      expect(body).toContain("https://scout.test/pipeline");
    }
  });

  it("handles a deal with only a date", () => {
    expect(dealReminderEmail({ items: [{ ...item, nextStep: null }], pipelineUrl: "x" }).text).toContain(
      "No next step written",
    );
  });
});
