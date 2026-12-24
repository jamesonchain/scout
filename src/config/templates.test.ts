import { describe, expect, it } from "vitest";
import { DEFAULT_TEMPLATES, TEMPLATE_IDS, TEMPLATE_VARIABLES } from "./templates";

const known = new Set<string>(TEMPLATE_VARIABLES.map((v) => v.token));
const tokens = (text: string) => [...text.matchAll(/\{([a-z0-9_]+)\}/g)].map((m) => m[1]!);
/** The email before its sign off: what the 120 word rule counts. */
const mainText = (body: string) => body.split("\nBest regards,")[0]!;
const SPAM_WORDS = /\b(free!|guarantee|act now|limited time|100%|amazing|#1|best in|urgent|risk free|click here)\b/i;

describe("default templates", () => {
  it("covers every template id once", () => {
    expect(DEFAULT_TEMPLATES.map((t) => t.id)).toEqual([...TEMPLATE_IDS]);
  });

  it("uses only variables Scout can fill", () => {
    for (const t of DEFAULT_TEMPLATES) {
      for (const token of tokens(`${t.subject ?? ""} ${t.body}`)) expect(known, `${t.id}: {${token}}`).toContain(token);
    }
  });

  it("keeps first emails under 120 words", () => {
    for (const id of ["no_website", "weak_site", "mobile", "google"]) {
      const t = DEFAULT_TEMPLATES.find((x) => x.id === id)!;
      expect(mainText(t.body).split(/\s+/).filter(Boolean).length, id).toBeLessThan(120);
    }
  });

  it("gives every email a subject, an opt out and one question", () => {
    for (const t of DEFAULT_TEMPLATES.filter((x) => x.channel === "email")) {
      expect(t.subject, t.id).toBeTruthy();
      expect(t.body, t.id).toContain("reply and I will not write again");
      if (t.id !== "breakup") expect(mainText(t.body).match(/\?/g)?.length, t.id).toBe(1);
    }
  });

  it("lets every message opt out", () => {
    for (const t of DEFAULT_TEMPLATES.filter((x) => x.channel === "message")) expect(t.body).toContain("Reply STOP");
  });

  it("avoids hype and spam words", () => {
    for (const t of DEFAULT_TEMPLATES) expect(`${t.subject ?? ""} ${t.body}`, t.id).not.toMatch(SPAM_WORDS);
  });
});
