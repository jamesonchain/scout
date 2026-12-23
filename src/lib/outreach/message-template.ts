import { MESSAGE_LIMITS } from "@/config/outreach";
import { messageCopySchema, type MessageCopy } from "./message-schema";
import type { OutreachPromptInput } from "./prompt";

const lower = (text: string) => (text ? text.charAt(0).toLowerCase() + text.slice(1) : text);
const sentence = (text: string) => text.trim().replace(/\.+$/, "");
const fit = (text: string) => (text.length <= MESSAGE_LIMITS.body ? text : `${text.slice(0, MESSAGE_LIMITS.body - 1).replace(/\s+\S*$/, "")}…`);

/**
 * Ready-made WhatsApp and SMS messages and a call script for when the AI
 * writer is unavailable, filled with the lead's real name, city and top
 * issue (or its missing website) and the sender's price range.
 */
export function messageTemplate(input: OutreachPromptInput): MessageCopy {
  const { business, sender } = input;
  const name = business.name.trim();
  const first = business.hasWebsite !== false ? input.issues[0] : undefined;
  const who = sender.businessName && sender.businessName !== sender.name ? `${sender.name} from ${sender.businessName}` : sender.name;
  const price = sender.priceRange?.trim();

  const opener = first
    ? `Hi, I'm ${sender.name}, I make websites for local businesses. I checked ${name}'s site and noticed ${lower(sentence(first.title))}. Want me to send the details?`
    : `Hi, I'm ${sender.name}, I make websites for local businesses. I found ${name} on Google but no website. Could I show you a simple one?`;

  const copy: MessageCopy = {
    opener: fit(opener),
    followUps: [
      fit(
        first
          ? `Hi again, just checking you saw my note about ${name}'s website. It's usually a quick fix and I'm happy to explain.`
          : `Hi again, a website would let people find ${name}, see your services and contact you any time. Happy to share an example.`,
      ),
      fit(`Last message from me. If a website for ${name} is ever on your list, just reply here.`),
    ],
    callScript: {
      opening: `Hi, this is ${who}. I'm calling about ${name}'s ${first ? "website" : "online presence"}. Have you got 30 seconds?`,
      offer: first
        ? `I looked at your site and saw ${lower(sentence(first.title))}. For a business${business.city ? ` in ${business.city}` : ""}, that can mean lost customers. I can fix it and send you a short report first.`
        : `People who search for you online only find a listing. I build simple websites so new customers can find ${name}, see your services and get in touch.`,
      priceAnswer: price
        ? `Most projects like this cost ${price}. I'll give you a fixed price before I start, so there are no surprises.`
        : "It depends on what you need. I can take a quick look for free and give you a fixed price before anything starts.",
    },
  };
  return messageCopySchema.parse(copy);
}
