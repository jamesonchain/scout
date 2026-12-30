import { OUTREACH_LIMITS, REPORT_LINK_TOKEN, SENDER_NAME_TOKEN, SUBJECT_COUNT } from "@/config/outreach";
import { clipText } from "@/lib/clip-text";
import type { OutreachPromptInput } from "./prompt";
import { outreachCopySchema, type OutreachCopy } from "./schema";

const lower = (text: string) => (text ? text.charAt(0).toLowerCase() + text.slice(1) : text);
const sentence = (text: string) => text.trim().replace(/\.+$/, "");
const subjects = (lines: string[]) => lines.slice(0, SUBJECT_COUNT).map((line) => clipText(line, OUTREACH_LIMITS.subject));

/** What the sender does, in a phrase that fits "I help local businesses with …". */
const SERVICE_PHRASE: Record<NonNullable<OutreachPromptInput["sender"]["service"]>, string> = {
  web_design: "websites that bring in customers",
  seo: "showing up on Google",
  web_development: "fast, working websites",
  marketing: "websites and getting found online",
};

function where(business: OutreachPromptInput["business"]): string {
  return business.city ? ` in ${business.city}` : "";
}

function priceLine(input: OutreachPromptInput): string {
  const price = input.sender.priceRange?.trim();
  return price ? `Most projects like this land between ${price}, and I'm happy to give you a fixed quote first.` : "";
}

/**
 * A ready-made pitch for when the AI writer is unavailable, filled with the
 * lead's real details: its name, city and the issues the scan found, or a
 * first-website pitch when it has none. Uses the same placeholders as AI
 * drafts, so it goes through the same finishing (report link, sender name,
 * business details and opt out). Always passes the stored-copy schema.
 */
export function outreachTemplate(input: OutreachPromptInput): OutreachCopy {
  const { business } = input;
  const name = business.name.trim();
  const service = input.sender.service ? SERVICE_PHRASE[input.sender.service] : "websites that bring in customers";
  const hasWebsite = business.hasWebsite !== false && input.issues.length > 0;
  const issues = input.issues.slice(0, 3);
  const price = priceLine(input);
  const signOff = `Best,\n${SENDER_NAME_TOKEN}`;

  if (!hasWebsite) {
    const reviews = business.reviewCount ? ` Your ${business.reviewCount} reviews show people already like you.` : "";
    const copy: OutreachCopy = {
      subjects: subjects([
        `A website for ${name}`,
        `Customers looking for ${name} online`,
        `Quick idea for ${name}`,
        `${name}: your first website`,
        `Helping ${name} get found`,
      ]),
      emails: {
        friendly: `Hi there,\n\nI came across ${name}${where(business)} and noticed you don't have a website yet.${reviews} A simple site would let new customers find you, see what you offer and get in touch, even outside opening hours.\n\nI help local businesses with ${service}. ${price}\n\nWould it be worth a quick chat this week?\n\n${signOff}`,
        direct: `Hi,\n\n${name} doesn't have a website, so people searching online find your competitors first. I build simple sites for local businesses that fix that. ${price}\n\nInterested in a quick call?\n\n${signOff}`,
        expert: `Hello,\n\nI looked for ${name}${where(business)} online and found a listing but no website of your own. Most customers check a business online before calling, and without a site you depend on the listing alone: no space for your services, prices, photos or a way to book.\n\nI help local businesses with ${service}: a fast, mobile friendly site with your services, contact details and a clear way to get in touch. ${price}\n\nCould I show you what that would look like for ${name}?\n\n${signOff}`,
      },
      followUps: [
        `Hi again,\n\nJust following up on my note about a website for ${name}. Happy to send a quick example of what it could look like, no obligation.\n\n${signOff}`,
        `Hi,\n\nLast note from me. If a website for ${name} is ever on your list, just reply and I'll put together a simple plan.\n\n${signOff}`,
      ],
    };
    return outreachCopySchema.parse(copy);
  }

  const first = issues[0]!;
  const list = issues.map((issue) => `- ${sentence(issue.title)}`).join("\n");
  const fixes = issues.map((issue) => `- ${sentence(issue.title)}: ${lower(sentence(issue.fix))}.`).join("\n");
  const copy: OutreachCopy = {
    subjects: subjects([
      `A few fixes for ${name}'s website`,
      `${sentence(first.title)} on your site`,
      `Quick website audit for ${name}`,
      `Ideas for ${name}'s website`,
      `${name}: a quick website check`,
    ]),
    emails: {
      friendly: `Hi there,\n\nI was looking at ${name}${where(business)} and ran a quick check on your website. A few things stood out that may be costing you customers:\n\n${list}\n\nI put the details in a short report:\n${REPORT_LINK_TOKEN}\n\nI help local businesses with ${service}. ${price}\n\nWould you like me to walk you through it?\n\n${signOff}`,
      direct: `Hi,\n\nI checked ${name}'s website. The biggest issue: ${lower(sentence(first.title))}. Full report:\n${REPORT_LINK_TOKEN}\n\nI can fix this for you. ${price}\n\nWorth a quick call?\n\n${signOff}`,
      expert: `Hello,\n\nI audited ${name}'s website and found a few problems worth fixing, with what each one needs:\n\n${fixes}\n\nThe full audit, with screenshots and scores, is here:\n${REPORT_LINK_TOKEN}\n\nI help local businesses with ${service}. ${price}\n\nCould we find 15 minutes to go through it?\n\n${signOff}`,
    },
    followUps: [
      `Hi again,\n\nFollowing up on the website audit I sent for ${name}. The main point was ${lower(sentence(first.title))}, which is usually a quick fix. The report is still here:\n${REPORT_LINK_TOKEN}\n\n${signOff}`,
      `Hi,\n\nLast note from me. If fixing ${name}'s website makes it onto your list, just reply and I'll send a simple plan and price.\n\n${signOff}`,
    ],
  };
  return outreachCopySchema.parse(copy);
}
