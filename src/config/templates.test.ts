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
  NO_PRESSURE,
  POLITE_OPT_OUT,
  REPLY_NAME,
  REPLY_TEMPLATES,
  WARM_TEMPLATES,
  SHORT_CHANNELS,
  TEMPLATE_BY_ID,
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
    mockupUrl: `https://tryscout.website/m/${reportSlug(name)}`,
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
      if (v.t.id === "breakup") continue;
      // A reply's question is filled in from what the lead has.
      const main = v.t.id === "reply" ? fillTemplate(mainText(v.body), templateValues(longest(), v.tone)).text : mainText(v.body);
      expect(main.match(/\?/g)?.length, id).toBe(1);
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
      // A lead who wrote back hears "no pressure" instead of "I won't message again".
      // Sharing the mockup they asked about ends on the short call instead.
      if (WARM_TEMPLATES.includes(v.t.id) && !REPLY_TEMPLATES.includes(v.t.id)) expect(v.body, `${v.t.id} ${v.tone}`).toMatch(/short call\.$/);
      else expect(v.body, `${v.t.id} ${v.tone}`).toContain(REPLY_TEMPLATES.includes(v.t.id) ? NO_PRESSURE[v.tone] : POLITE_OPT_OUT[v.tone]);
    }
    for (const v of versions) expect(v.body, `${v.t.id} ${v.tone}`).not.toMatch(/reply stop/i);
  });

  it("says where the business was found, never “looking for [niche] in [city]”", () => {
    for (const v of versions) expect(v.body, `${v.t.id} ${v.tone}`).not.toMatch(/looking (for|at) \{niche\}|\{niche\} in \{city\}/);
  });

  it("opens messages and scripts with a greeting and the sender's intro, never the workspace", () => {
    for (const v of versions.filter((x) => ["message_opener", "message_reply", "social_dm", "call_script", "walk_in"].includes(x.t.id))) {
      expect(v.body, `${v.t.id} ${v.tone}`).toContain("{greeting}");
      // A reply goes to someone who already knows who wrote.
      if (v.t.id !== "message_reply") expect(v.body, `${v.t.id} ${v.tone}`).toContain("{intro}");
    }
    for (const v of versions) expect(v.body).not.toMatch(/workspace/i);
  });

  it("avoids hype and spam words", () => {
    for (const v of versions) expect(`${v.subject ?? ""} ${v.body}`, `${v.t.id} ${v.tone}`).not.toMatch(SPAM_WORDS);
  });

  it("never offers the website itself for free: the mockup is a preview, the site a paid project", () => {
    const leads = { "no website": longest({ hasWebsite: false }), "a report": longest(), "no report yet": longest({}, "") };
    for (const [label, input] of Object.entries(leads)) {
      for (const v of versions) {
        const values = templateValues({ ...input, reportUrl: input.reportUrl || null }, v.tone);
        const text = fillTemplate(`${v.subject ?? ""}\n\n${v.body}`, values).text;
        const id = `${v.t.id} ${v.tone} with ${label}`;
        if (!REPLY_TEMPLATES.includes(v.t.id)) {
          expect(text, id).not.toMatch(/\bfree\b/i);
          continue;
        }
        // Only a reply says what is free, and it says so about the preview, next to the paid project.
        for (const sentence of text.split(/(?<=[.?!])\s+/).filter((x) => /\bfree\b/i.test(x))) {
          expect(sentence, id).toMatch(/^The (mockup|review) is free\b/);
        }
        expect(text, id).toContain("paid project");
      }
    }
  });

  it("offers a quick mockup and building the site, without a website", () => {
    const input = longest({ hasWebsite: false });
    const formal = templateValues({ ...input, reportUrl: null }, "formal");
    expect(formal.offer_line).toBe(
      "I can put together a quick one page mockup so you can see what a site could look like. If you like it, I would build it for you.",
    );
    expect(formal.message_pitch).toContain("I can put together a quick mockup so you can see what a site could look like. If you like it, I would build it for you.");
    expect(templateValues({ ...input, reportUrl: null }, "friendly").call_offer).toContain("If you like it, I'd build it for you.");
  });

  it("offers a reply for a lead who answered, by email and by message", () => {
    const replies = DEFAULT_TEMPLATES.filter((t) => REPLY_TEMPLATES.includes(t.id));
    expect(replies.map((t) => [t.channel, t.name])).toEqual([
      ["email", REPLY_NAME],
      ["message", REPLY_NAME],
    ]);
    const input = longest({ hasWebsite: false });
    const { text } = fillTemplate(TEMPLATE_BY_ID.reply.body, templateValues({ ...input, reportUrl: null }, "friendly"));
    expect(text).toContain(
      "Thanks for getting back to me. The mockup is free, so you can see the idea before deciding anything. If you like it, I'd build the full website as a paid project, and I'll share the price once I know what you need.",
    );
    expect(text).toContain("Would you want mainly a profile of the business, or also online bookings? Happy to do a short call if that's easier.");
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
    expect(text).toMatch(/^Good morning! I'm Ada, a web designer here in Lagos\. I found Bella Salon on Google Maps and made you a short review of your website/);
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

describe("call script", () => {
  const parts = ["Opening", "Why I'm calling", "A question for them", "The offer", "Ask for a short meeting", 'If they say "send me an email"', "If they say"];

  it("has a short opener, the reason, a question, the offer, a meeting ask and the common answers, in both tones", () => {
    for (const tone of TEMPLATE_TONES) {
      const { body } = templateText(TEMPLATE_BY_ID.call_script, tone);
      let at = -1;
      for (const part of parts) {
        const next = body.indexOf(part, at + 1);
        expect(next, `${tone}: ${part}`).toBeGreaterThan(at);
        at = next;
      }
    }
  });

  it("calls about the lead's real issue, with the sender's details, and never offers free work", () => {
    const input = longest();
    const { text, missing } = fillTemplate(TEMPLATE_BY_ID.call_script.body, templateValues(input, "friendly"));
    expect(missing).toEqual([]);
    expect(text).toContain("is this Shedevr Dessert Elegance Cafe-Patisserie?");
    expect(text).toContain("Alexandra, a marketing consultant");
    expect(text).toContain("noticed slow on phones. That could be costing you enquiries from people searching for bakeries in Portland.");
    expect(text).toContain("What's the best email for you?");
    expect(text).toContain("15 minute call or meeting this week");
    expect(text).not.toMatch(/\bfree\b/i);
  });

  it("without a website, says so and offers a mockup, then a paid build", () => {
    const input = { ...longest({ hasWebsite: false }), issues: [], reportUrl: null };
    const { text } = fillTemplate(templateText(TEMPLATE_BY_ID.call_script, "formal").body, templateValues(input, "formal"));
    expect(text).toContain("I could not find a website for Shedevr Dessert Elegance Cafe-Patisserie.");
    expect(text).toContain("quick mockup so you can see what a site could look like. If you like it, I would build it for you.");
    expect(text).not.toMatch(/\bfree\b/i);
  });
});
