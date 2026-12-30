import "server-only";
import { REPORT_LINK_TOKEN, SENDER_NAME_TOKEN } from "@/config/outreach";
import { MESSAGE_SYSTEM_PROMPT } from "@/lib/outreach/message-prompt";
import { NO_WEBSITE_SYSTEM_PROMPT, OUTREACH_SYSTEM_PROMPT } from "@/lib/outreach/prompt";
import { REDESIGN_SYSTEM_PROMPT } from "@/lib/reports/redesign-copy";
import { AiError, type AiProvider } from "@/server/ai/types";

const field = (prompt: string, label: string) =>
  new RegExp(`^${label}: (.+)$`, "m").exec(prompt)?.[1]?.trim() ?? null;

function outreachAnswer(prompt: string) {
  const name = field(prompt, "Business") ?? "your business";
  const body = (opening: string) =>
    `Hi there,\n\n${opening} The site for ${name} takes a long time to load on phones, and the contact form is hard to find, so some visitors leave before they call.\n\nI put the details in a short audit:\n${REPORT_LINK_TOKEN}\n\nWould it help if I walked you through it?\n\nThanks,\n${SENDER_NAME_TOKEN}`;
  return {
    subjects: [
      `A few notes on ${name}'s website`,
      "Your homepage on phones",
      `Quick audit for ${name}`,
      "Two fixes for more calls",
      "Your contact form",
    ],
    emails: {
      friendly: body("I was looking at local businesses and spotted a couple of easy wins on your website."),
      direct: body("I audited your website and found two problems worth fixing."),
      expert: body("I ran a technical audit of your website, and two issues stand out for how they affect enquiries."),
    },
    followUps: [
      `Hi there,\n\nFollowing up on my note about ${name}'s website. The audit also shows the page title is missing, which hurts how you appear on Google.\n\n${REPORT_LINK_TOKEN}\n\n${SENDER_NAME_TOKEN}`,
      `Hi there,\n\nI'll close the loop here. If improving the website is ever on your list, the audit is still there for you.\n\n${SENDER_NAME_TOKEN}`,
    ],
  };
}

function noWebsiteAnswer(prompt: string) {
  const name = field(prompt, "Business") ?? "your business";
  const body = (opening: string) =>
    `Hi there,\n\n${opening} I couldn't find a website for ${name}, so people searching for you on Google mostly see your listing and your competitors.\n\nA simple site with your services, hours and a quote form would fix that.\n\nWould that be useful?\n\nThanks,\n${SENDER_NAME_TOKEN}`;
  return {
    subjects: [`A website for ${name}`, "Found on Google", `${name} online`, "Your listing, and a site", "A quick idea"],
    emails: {
      friendly: body("I was looking at local businesses near you."),
      direct: body("I build websites for local businesses."),
      expert: body("I help local businesses get found online."),
    },
    followUps: [
      `Hi there,\n\nFollowing up on my note. A site also lets customers check your hours before they call.\n\n${SENDER_NAME_TOKEN}`,
      `Hi there,\n\nI'll close the loop here. If a website is ever on your list, I'm happy to help.\n\n${SENDER_NAME_TOKEN}`,
    ],
  };
}

function messagesAnswer(prompt: string) {
  const name = field(prompt, "Business") ?? "your business";
  return {
    opener: `Hi, I build websites for local businesses and had a look at ${name} online. I have a couple of quick ideas to bring in more calls. Can I send them over?`,
    followUps: [
      `Hi again, just checking you saw my note about ${name}. It only takes a minute to go through.`,
      `Last message from me. If a better website for ${name} is ever on your list, just reply here.`,
    ],
    callScript: {
      opening: `Hi, I'm calling about ${name}'s website. Have you got 30 seconds?`,
      offer: "I help local businesses get more calls from their website, and I have two quick fixes in mind for yours.",
      priceAnswer: "It depends on what you need. I'd take a quick look first and give you a fixed price before any work starts.",
    },
  };
}

function redesignAnswer(prompt: string) {
  const name = field(prompt, "Business name") ?? "Local business";
  const city = field(prompt, "City");
  return {
    headline: `${name}${city ? `, serving ${city}` : ""}`.slice(0, 70),
    subheadline: "Clear prices, quick replies and work done right the first time. Tell us what you need and we will get back to you today.",
    ctaLabel: "Get a free quote",
    services: [
      { title: "Repairs", description: "Fast, careful repairs with a clear quote before any work starts." },
      { title: "Installations", description: "New installations planned around your home and your schedule." },
      { title: "Inspections", description: "A thorough check with a plain written summary of what we found." },
    ],
    trustLine: "",
  };
}

/**
 * Stands in for the AI provider on the offline e2e server (see
 * isOfflineE2e). It answers Scout's two prompts, outreach emails and
 * redesign copy, with fixed copy that fills in the business's name, so
 * flows that write with AI run end to end without calling a model.
 */
export const offlineAi: AiProvider = {
  name: "offline",
  model: "offline",
  async generateJson(request) {
    const answer =
      request.system === OUTREACH_SYSTEM_PROMPT
        ? outreachAnswer(request.prompt)
        : request.system === NO_WEBSITE_SYSTEM_PROMPT
          ? noWebsiteAnswer(request.prompt)
          : request.system === MESSAGE_SYSTEM_PROMPT
          ? messagesAnswer(request.prompt)
          : request.system === REDESIGN_SYSTEM_PROMPT
          ? redesignAnswer(request.prompt)
          : null;
    if (!answer) throw new AiError("The offline AI only knows Scout's own prompts", false);
    return { text: JSON.stringify(answer), usage: { inputTokens: 0, outputTokens: 0 } };
  },
};
