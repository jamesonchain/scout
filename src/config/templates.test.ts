import { describe, expect, it } from "vitest";
import { smsText } from "@/lib/outreach/sms-opt-out";
import { fillTemplate, fillToFit } from "@/lib/templates/fill";
import { compactTemplateValues, templateValues, type TemplateInput } from "@/lib/templates/variables";
import { reportSlug } from "@/lib/reports/slug";
import {
  DEFAULT_TEMPLATES,
  EMAIL_CLOSING,
  EMAIL_OPT_OUT,
  MESSAGE_LIMIT,
  POLITE_OPT_OUT,
  SHORT_CHANNELS,
  TEMPLATE_IDS,
  TEMPLATE_TONES,
  TEMPLATE_VARIABLES,
  templateText,
} from "./templates";

const known = new Set<string>(TEMPLATE_VARIABLES.map((v) => v.token));
const tokens = (text: string) => [...text.matchAll(/\{([a-z0-9_]+)\}/g)].map((m) => m[1]!);
/** The email between its greeting and sign off: what the 120 word rule counts. */
const mainText = (body: string) => body.split(/\n(?:Thanks,|Kind regards,)\n/)[0]!.split("\n\n").slice(1).join("\n\n");
const SPAM_WORDS = /\b(free!|guarantee|act now|limited time|100%|amazing|#1|best in|urgent|risk free|click here)\b/i;
/** Every template in every tone. */
const versions = DEFAULT_TEMPLATES.flatMap((t) => TEMPLATE_TONES.map((tone) => ({ t, tone, ...templateText(t, tone) })));

/** The longest details Scout is likely to see: a 40 character name, a full sender profile and the longest report link. */
function longest(overrides: Partial<TemplateInput["lead"]> = {}, reportUrl: string | null = null): TemplateInput {
  const name = "Shedevr Dessert Elegance Cafe-Patisserie";
  return {
    lead: { name, city: "Portland", category: "Bakery", hasWebsite: true, rating: 4.9, reviewCount: 300, source: "google_places", ...overrides },
    searchedNiche: "bakeries",
    issues: [{ category: "speed", description: "Slow on phones." }],
    reportUrl: reportUrl === null ? `https://tryscout.website/r/${reportSlug(name)}` : reportUrl,
    senderAddress: null,
    sender: {
      name: "Alexandra Johnson-Whitfield",
      role: "marketing consultant",
      studioName: "Northside Web Studio",
      city: "Portland",
      service: null,
      portfolioUrl: "https://northside-web-studio.example/work",
      startingPrice: null,
      signature: null,
    },
  };
}

describe("default templates", () => {
  it("covers every template id once", () => {
    expect(DEFAULT_TEMPLATES.map((t) => t.id)).toEqual([...TEMPLATE_IDS]);
  });

  it("uses only variables Scout can fill, in both tones", () => {
    for (const v of versions) {
      for (const token of tokens(`${v.subject ?? ""} ${v.body}`)) expect(known, `${v.t.id} ${v.tone}: {${token}}`).toContain(token);
    }
  });

  it("has a different Formal and Friendly version of every template", () => {
    for (const t of DEFAULT_TEMPLATES) expect(t.formal.body, t.id).not.toBe(t.body);
  });

  it("keeps first emails under 120 words", () => {
    for (const v of versions.filter((x) => ["no_website", "weak_site", "mobile", "google"].includes(x.t.id))) {
      expect(mainText(v.body).split(/\s+/).filter(Boolean).length, `${v.t.id} ${v.tone}`).toBeLessThan(120);
    }
  });

  it("gives every email a subject, a closing, an opt out and one question", () => {
    for (const v of versions.filter((x) => x.t.channel === "email")) {
      const id = `${v.t.id} ${v.tone}`;
      expect(v.subject, id).toBeTruthy();
      expect(v.body, id).toContain(EMAIL_CLOSING[v.tone]);
      expect(v.body, id).toContain(EMAIL_OPT_OUT[v.tone]);
      if (v.t.id !== "breakup") expect(mainText(v.body).match(/\?/g)?.length, id).toBe(1);
    }
  });

  it("opens Formal emails with “Dear” and Friendly ones with “Hi”", () => {
    for (const t of DEFAULT_TEMPLATES.filter((x) => x.channel === "email")) {
      expect(t.formal.body.startsWith("Dear {business} team,"), t.id).toBe(true);
      expect(t.body.startsWith("Hi {business} team,"), t.id).toBe(true);
    }
  });

  it("lets every message, direct message and form note opt out like a person, never with “Reply STOP”", () => {
    for (const v of versions.filter((x) => SHORT_CHANNELS.includes(x.t.channel))) {
      expect(v.body, `${v.t.id} ${v.tone}`).toContain(POLITE_OPT_OUT[v.tone]);
    }
    for (const v of versions) expect(v.body, `${v.t.id} ${v.tone}`).not.toMatch(/reply stop/i);
  });

  it("says where the business was found, never “looking for [niche] in [city]”", () => {
    for (const v of versions) expect(v.body, `${v.t.id} ${v.tone}`).not.toMatch(/looking (for|at) \{niche\}|\{niche\} in \{city\}/);
  });

  it("opens messages and scripts with a greeting and the sender's intro, never the workspace", () => {
    for (const v of versions.filter((x) => ["message_opener", "social_dm", "call_script", "walk_in"].includes(x.t.id))) {
      expect(v.body, `${v.t.id} ${v.tone}`).toContain("{greeting}");
      expect(v.body, `${v.t.id} ${v.tone}`).toContain("{intro}");
    }
    for (const v of versions) expect(v.body).not.toMatch(/workspace/i);
  });

  it("avoids hype and spam words", () => {
    for (const v of versions) expect(`${v.subject ?? ""} ${v.body}`, `${v.t.id} ${v.tone}`).not.toMatch(SPAM_WORDS);
  });

  it("keeps the contact form message short, with no subject", () => {
    const form = DEFAULT_TEMPLATES.find((t) => t.id === "form_message")!;
    expect(form.subject).toBeNull();
    expect(form.formal.subject).toBeNull();
  });
});

describe("the 300 character limit", () => {
  const cases = {
    "a report link": longest(),
    "no report yet": longest({}, ""),
    "no website": longest({ hasWebsite: false }),
  };

  for (const [label, input] of Object.entries(cases)) {
    it(`keeps every message, direct message and form note under ${MESSAGE_LIMIT} characters with ${label}`, () => {
      for (const tone of TEMPLATE_TONES) {
        const values = { ...templateValues({ ...input, reportUrl: input.reportUrl || null }, tone), greeting: "Good afternoon" };
        const shorter = compactTemplateValues({ ...input, reportUrl: input.reportUrl || null }, tone);
        for (const t of DEFAULT_TEMPLATES.filter((x) => SHORT_CHANNELS.includes(x.channel))) {
          const { text, missing } = fillToFit(templateText(t, tone).body, values, shorter, MESSAGE_LIMIT);
          const id = `${t.id} ${tone}`;
          expect(missing, id).toEqual([]);
          expect(text.length, `${id}: ${text}`).toBeLessThanOrEqual(MESSAGE_LIMIT);
          if (t.channel === "message") expect(smsText(text, "US").length, `${id} as a US text`).toBeLessThanOrEqual(MESSAGE_LIMIT);
        }
      }
    });
  }

  it("keeps the full intro and source when they fit", () => {
    const input: TemplateInput = {
      ...longest({ name: "Bella Salon" }),
      sender: { ...longest().sender, name: "Ada Obi", role: "web designer", city: "Lagos" },
    };
    input.lead.city = "Lagos";
    const values = { ...templateValues(input, "friendly"), greeting: "Good morning" };
    const opener = DEFAULT_TEMPLATES.find((t) => t.id === "message_opener")!;
    const { text } = fillToFit(opener.body, values, compactTemplateValues(input, "friendly"), MESSAGE_LIMIT);
    expect(text).toMatch(/^Good morning! I'm Ada, a web designer here in Lagos\. I found Bella Salon on Google Maps and made you a free website review/);
    expect(text.endsWith(POLITE_OPT_OUT.friendly)).toBe(true);
  });

  it("fills a Formal opener for a law firm", () => {
    const input: TemplateInput = {
      ...longest({ name: "Okafor & Partners", category: "Law firm", city: "Lagos" }, ""),
      reportUrl: null,
      sender: { ...longest().sender, name: "Ada Obi", role: "web designer", city: "Lagos" },
    };
    const { text } = fillTemplate(DEFAULT_TEMPLATES.find((t) => t.id === "message_opener")!.formal.body, {
      ...templateValues(input, "formal"),
      greeting: "Good evening",
    });
    expect(text).toBe(
      "Good evening. My name is Ada Obi, a web designer here in Lagos. I found Okafor & Partners on Google Maps and have a few suggestions for your website. May I send them over? If not, I will not message again.",
    );
  });
});
