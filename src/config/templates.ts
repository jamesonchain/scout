/**
 * Scout's outreach templates. Each is filled with the lead's real details
 * and the sender's profile, and every workspace can save its own version
 * of any of them. Written to one standard: formal and warm, about the
 * business rather than the sender, one issue they can check themselves,
 * one small offer and one easy question. First emails stay under 120 words.
 */

export type TemplateChannel = "email" | "message" | "call" | "social" | "form" | "visit";

export const TEMPLATE_IDS = [
  "no_website",
  "weak_site",
  "mobile",
  "google",
  "follow_up_1",
  "follow_up_2",
  "breakup",
  "message_opener",
  "message_follow_up",
  "social_dm",
  "form_message",
  "call_script",
  "walk_in",
] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export type OutreachTemplate = {
  id: TemplateId;
  channel: TemplateChannel;
  name: string;
  /** When to use it, shown in the picker. */
  description: string;
  /** Emails only. */
  subject: string | null;
  body: string;
  /** Days until the follow up Scout suggests after it is used; null when none follows. */
  followUpDays: number | null;
};

/** Each channel's tab, in the order Scout prefers them. */
export const TEMPLATE_CHANNELS: Record<TemplateChannel, string> = {
  email: "Email",
  message: "WhatsApp or SMS",
  call: "Call script",
  social: "Instagram or Facebook",
  form: "Contact form",
  visit: "In person",
};

/**
 * What a template can use. Optional ones vanish quietly when blank; when a
 * required one is blank, its whole paragraph is left out, so a template
 * never claims something Scout doesn't know.
 */
export const TEMPLATE_VARIABLES = [
  { token: "business", label: "Business name", optional: false },
  { token: "city", label: "City", optional: false },
  { token: "niche", label: "Niche searched, like “dentists”", optional: false },
  { token: "issue_1", label: "Top issue from the scan", optional: false },
  { token: "issue_2", label: "Second issue from the scan", optional: false },
  { token: "mobile_issue", label: "Top phone or speed issue", optional: false },
  { token: "google_issue", label: "Top search issue", optional: false },
  { token: "website_health", label: "Website health from the scan, like “85 out of 100”", optional: false },
  { token: "report_link", label: "Link to the free audit report", optional: false },
  { token: "with_reviews", label: "“ with strong reviews”, only when the listing has them", optional: true },
  { token: "offer_line", label: "The offer: the report link, or a free mock up when there is no website", optional: false },
  { token: "message_offer", label: "A shorter offer for WhatsApp and text messages", optional: false },
  { token: "call_offer", label: "The offer for a call", optional: false },
  { token: "price_sentence", label: "Your starting price as a sentence", optional: true },
  { token: "sender_name", label: "Your name", optional: false },
  { token: "studio_name", label: "Your business or studio", optional: true },
  { token: "portfolio_link", label: "Your portfolio link", optional: true },
  { token: "service", label: "What you do, after “I”", optional: false },
  { token: "signature", label: "Your signature", optional: true },
  { token: "sender_address", label: "Your business address, for cold email rules", optional: true },
] as const;
export type TemplateToken = (typeof TEMPLATE_VARIABLES)[number]["token"];

const SIGN_OFF = `Best regards,
{sender_name}
{studio_name} · {portfolio_link}
{signature}
{sender_address}`;

/** Cold email rules (CAN-SPAM, PECR) ask for an easy way to opt out. */
const OPT_OUT = "If you would rather not hear from me, just reply and I will not write again.";

const email = (id: TemplateId, name: string, description: string, subject: string, main: string, followUpDays: number | null): OutreachTemplate => ({
  id,
  channel: "email",
  name,
  description,
  subject,
  body: `Hi {business} team,\n\n${main}\n\n${SIGN_OFF}\n\n${OPT_OUT}`,
  followUpDays,
});

export const DEFAULT_TEMPLATES: readonly OutreachTemplate[] = [
  email(
    "no_website",
    "No website",
    "For a business with a listing but no website of its own.",
    "Customers searching for {business} in {city}",
    `I searched for {niche} in {city} and found your business{with_reviews}, but no website. Many customers now check a site before calling, so some of them may be choosing a competitor they can find online.

I {service}. I could put together a free one page mock up of a site for {business}, so you can see what it would look like.

Would you be open to a quick 10 minute call this week?`,
    3,
  ),
  email(
    "weak_site",
    "Weak or outdated website",
    "For a site with problems a visitor would notice.",
    "A quick note on the {business} website",
    `I was looking at {niche} in {city} and visited your website. One thing stood out: {issue_1}. You can check it yourself in a minute, and it is the kind of thing that quietly costs a business enquiries.

A quick audit gives the site a website health of {website_health}.

I {service}. I put together a short free review of your site with the details: {report_link}

Would it help if I walked you through it on a 10 minute call?`,
    3,
  ),
  email(
    "mobile",
    "Slow or broken on mobile",
    "When the site is slow or hard to use on a phone.",
    "{business} on a phone",
    `I looked up your website on my phone while searching for {niche} in {city}, and noticed that {mobile_issue}. Most local searches happen on phones, so this is often where enquiries are lost.

I {service}. Here is a short free review with what I found and how it could be fixed: {report_link}

Would you be open to a quick 10 minute call to go through it?`,
    3,
  ),
  email(
    "google",
    "Not showing on Google",
    "When the site is missing what Google needs to show it in local searches.",
    "Finding {business} on Google",
    `I was looking at {niche} in {city} and visited your website. I noticed that {google_issue}. That can make it harder for Google to show your business to people searching nearby.

I {service}. I put together a short free review with the details: {report_link}

Would a 10 minute call this week be useful?`,
    3,
  ),
  email(
    "follow_up_1",
    "Follow up 1",
    "Three days after the first email, if there is no reply.",
    "Following up: {business} website",
    `I wanted to follow up on my note from earlier this week about your website.

The free review is still here if you would like a look: {report_link}

Would a short call later this week suit you?`,
    4,
  ),
  email(
    "follow_up_2",
    "Follow up 2",
    "A week after the first email, if there is still no reply.",
    "One more note for {business}",
    `I know you are busy, so this is my last follow up for now. If a better website is on your list this year, I would be glad to help, starting with one small fix: {issue_1}.

Is this worth a short conversation, or should I check back in a few months?`,
    7,
  ),
  email(
    "breakup",
    "Breakup email",
    "The last email, when there has been no reply.",
    "Closing the loop",
    `I have not heard back, so I will not keep writing. If you ever want a second pair of eyes on your website, just reply to this email and I will be happy to help.

All the best to you and the team.`,
    null,
  ),
  {
    id: "message_opener",
    channel: "message",
    name: "Short opener",
    description: "A first WhatsApp or text message, under 300 characters.",
    subject: null,
    body: `Hi {business}, I'm {sender_name} from {studio_name}. I found you looking for {niche} in {city}. {message_offer} Open to a quick chat? Reply STOP to opt out.`,
    followUpDays: 3,
  },
  {
    id: "message_follow_up",
    channel: "message",
    name: "Follow up",
    description: "A few days after the opener, if there is no reply.",
    subject: null,
    body: `Hi {business}, just following up on my message about your website. Happy to send more detail or answer any questions. Reply STOP and I won't message again. {sender_name}`,
    followUpDays: null,
  },
  {
    id: "social_dm",
    channel: "social",
    name: "Direct message",
    description: "A first message on the business's Instagram or Facebook page, under 300 characters.",
    subject: null,
    body: `Hi {business}, I'm {sender_name} from {studio_name}. I found you looking for {niche} in {city}. {message_offer} Open to a chat? If not, I won't message again.`,
    followUpDays: 3,
  },
  {
    id: "form_message",
    channel: "form",
    name: "Contact form message",
    description: "For the contact form on their website: no subject line, short and polite.",
    subject: null,
    body: `Hello {business} team,

I'm {sender_name} from {studio_name}. I {service}, and I came across you while looking at {niche} in {city}.

{offer_line}

Would you be open to a short chat this week?

{sender_name}
{portfolio_link}

If you would rather not hear from me, just say so and I will not write again.`,
    followUpDays: 5,
  },
  {
    id: "call_script",
    channel: "call",
    name: "Call script",
    description: "A 30 second call: the opening line, the offer and two common answers.",
    subject: null,
    body: `Opening
Hi, is this {business}? My name is {sender_name}. I was looking at {niche} in {city} and had a quick idea for your website. Do you have a minute?

The offer
{call_offer}

If they ask how much it costs
It depends on what you need. {price_sentence} I would send you a fixed quote first, so there are no surprises.

If they say they are not interested
No problem at all, thank you for your time. Would it be all right if I emailed you the free review anyway, in case it is useful later?`,
    followUpDays: 2,
  },
  {
    id: "walk_in",
    channel: "visit",
    name: "Walk in script",
    description: "30 seconds at the counter: who you are, the offer and two common answers. Go when it's quiet.",
    subject: null,
    body: `Opening
Hi, is the owner or manager in? I'm {sender_name}, I work with {niche} here in {city}. I won't keep you, it's thirty seconds.

The offer
{call_offer}

If they ask how much it costs
It depends on what you need. {price_sentence} I would send you a fixed quote first, so there are no surprises.

If they say they are not interested
No problem at all, thanks for your time. Can I leave my details in case it's useful later?`,
    followUpDays: 2,
  },
];

export const TEMPLATE_BY_ID = Object.fromEntries(DEFAULT_TEMPLATES.map((t) => [t.id, t])) as Record<TemplateId, OutreachTemplate>;
