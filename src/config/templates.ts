/**
 * Scout's outreach templates. Each is filled with the lead's real details
 * and the sender's profile, and every workspace can save its own version
 * of any of them. Every template comes in two tones: Formal (law firms,
 * clinics, finance) and Friendly (salons, restaurants, shops). Written to one
 * standard: about the business rather than the sender, one issue they can
 * check themselves, one small offer and one easy question. A mockup or a
 * review is a quick preview; the website itself is always a paid project,
 * so no template offers the work for free. First emails stay
 * under 120 words; messages, direct messages and contact form notes under 300
 * characters, and they read like one person writing, not a bulk text.
 */

export type TemplateChannel = "email" | "message" | "call" | "social" | "form" | "visit";

export const TEMPLATE_TONES = ["formal", "friendly"] as const;
export type TemplateTone = (typeof TEMPLATE_TONES)[number];

export const TEMPLATE_TONE_LABELS: Record<TemplateTone, { label: string; description: string }> = {
  formal: { label: "Formal", description: "For law firms, clinics, finance and other professional services." },
  friendly: { label: "Friendly", description: "For salons, restaurants, shops and other everyday businesses." },
};

export const TEMPLATE_IDS = [
  "no_website",
  "weak_site",
  "mobile",
  "google",
  "follow_up_1",
  "follow_up_2",
  "breakup",
  "reply",
  "mockup",
  "message_opener",
  "message_follow_up",
  "message_reply",
  "message_mockup",
  "social_dm",
  "form_message",
  "call_script",
  "walk_in",
] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

/** The words of a template in one tone. */
export type TemplateText = {
  /** Emails only. */
  subject: string | null;
  body: string;
};

export type OutreachTemplate = TemplateText & {
  id: TemplateId;
  channel: TemplateChannel;
  name: string;
  /** When to use it, shown in the picker. */
  description: string;
  /** The formal version. subject and body above are the friendly one, which a workspace's own edit replaces. */
  formal: TemplateText;
  /** Days until the follow up Scout suggests after it is used; null when none follows. */
  followUpDays: number | null;
};

/** The template's words in a tone. */
export function templateText(template: OutreachTemplate, tone: TemplateTone): TemplateText {
  return tone === "formal" ? template.formal : { subject: template.subject, body: template.body };
}

/** True when both tones read the same, as a workspace's own version does. */
export function hasOneVersion(template: OutreachTemplate): boolean {
  return template.formal.body === template.body && template.formal.subject === template.subject;
}

/** Each channel's tab, in the order Scout prefers them. */
export const TEMPLATE_CHANNELS: Record<TemplateChannel, string> = {
  email: "Email",
  message: "WhatsApp or SMS",
  call: "Call script",
  social: "Instagram or Facebook",
  form: "Contact form",
  visit: "In person",
};

/** Channels typed into a chat or a form, which keep to MESSAGE_LIMIT characters. */
export const SHORT_CHANNELS: readonly TemplateChannel[] = ["message", "social", "form"];

/** Chat apps cut or bury longer openers. */
export const MESSAGE_LIMIT = 300;

/** How a WhatsApp message or direct message lets the business say no, in each tone. A person writes this, not "Reply STOP". */
export const POLITE_OPT_OUT: Record<TemplateTone, string> = {
  friendly: "If not, no worries, I won't message again.",
  formal: "If not, I will not message again.",
};

/**
 * How a reply to a lead who answered leaves them free to say no. They wrote
 * first, so it reads as no pressure rather than "I won't message again".
 */
export const NO_PRESSURE: Record<TemplateTone, string> = {
  friendly: "Happy to do a short call too. No pressure either way.",
  formal: "A short call is fine too. No obligation either way.",
};

/** What the picker calls the templates for a lead who wrote back. */
export const REPLY_NAME = "Reply: they answered";

/** Templates for a lead who wrote back, rather than a first message or a follow up. */
export const REPLY_TEMPLATES: readonly TemplateId[] = ["reply", "message_reply"];

/** What the picker calls the templates that share a mockup. */
export const MOCKUP_NAME = "Mockup: share the link";

/** Templates that share the mockup with a lead who is interested. */
export const MOCKUP_TEMPLATES: readonly TemplateId[] = ["mockup", "message_mockup"];

/** Templates for a lead who already wrote back, so they skip the cold opt out line. */
export const WARM_TEMPLATES: readonly TemplateId[] = [...REPLY_TEMPLATES, ...MOCKUP_TEMPLATES];

/**
 * What a template can use. Optional ones vanish quietly when blank; when a
 * required one is blank, its whole paragraph is left out, so a template
 * never claims something Scout doesn't know.
 */
export const TEMPLATE_VARIABLES = [
  { token: "greeting", label: "Good morning, afternoon or evening, by your clock", optional: false },
  { token: "intro", label: "Who you are: “I'm Ada, a web designer here in Lagos”", optional: false },
  { token: "business", label: "Business name", optional: false },
  { token: "found_on", label: "Where Scout found the business, like “on Google Maps”", optional: true },
  { token: "city", label: "City", optional: false },
  { token: "niche", label: "Niche searched, like “dentists”", optional: false },
  { token: "issue_1", label: "Top issue from the scan", optional: false },
  { token: "issue_2", label: "Second issue from the scan", optional: false },
  { token: "mobile_issue", label: "Top phone or speed issue", optional: false },
  { token: "google_issue", label: "Top search issue", optional: false },
  { token: "website_health", label: "Website health from the scan, like “85 out of 100”", optional: false },
  { token: "report_link", label: "Link to the audit report", optional: false },
  { token: "with_reviews", label: "“ with strong reviews”, only when the listing has them", optional: true },
  { token: "offer_line", label: "The offer: the report link, or a quick mockup when there is no website", optional: false },
  { token: "message_offer", label: "A shorter offer for WhatsApp and text messages", optional: false },
  { token: "message_pitch", label: "Where you found them and the offer, in one or two short sentences, for messages", optional: false },
  { token: "call_reason", label: "Why you're calling: their top issue, or that Scout found no website", optional: false },
  { token: "call_offer", label: "The offer for a call", optional: false },
  { token: "reply_offer", label: "For a lead who replied: the mockup or review comes first, the website is a paid project", optional: false },
  { token: "reply_question", label: "For a lead who replied: one question about what they need", optional: false },
  { token: "mockup_link", label: "Link to the mockup you made for this lead", optional: false },
  { token: "price_sentence", label: "Your starting price as a sentence", optional: true },
  { token: "sender_name", label: "Your name", optional: false },
  { token: "sender_first_name", label: "Your first name", optional: false },
  { token: "studio_name", label: "Your business or studio", optional: true },
  { token: "portfolio_link", label: "Your portfolio link", optional: true },
  { token: "service", label: "What you do, after “I”", optional: false },
  { token: "signature", label: "Your signature", optional: true },
  { token: "sender_address", label: "Your business address, for cold email rules", optional: true },
] as const;
export type TemplateToken = (typeof TEMPLATE_VARIABLES)[number]["token"];

const signOff = (closing: string) => `${closing}
{sender_name}
{studio_name} · {portfolio_link}
{signature}
{sender_address}`;

/** Cold email rules (CAN-SPAM, PECR) ask for an easy way to opt out. */
export const EMAIL_OPT_OUT: Record<TemplateTone, string> = {
  friendly: "If you'd rather not hear from me, just reply and I won't write again.",
  formal: "If you would rather not hear from me, just reply and I will not write again.",
};

/** The closing line above the sender's name, in each tone. */
export const EMAIL_CLOSING: Record<TemplateTone, string> = { friendly: "Thanks,", formal: "Kind regards," };

type EmailText = { subject: string; main: string };

const email = (
  id: TemplateId,
  name: string,
  description: string,
  friendly: EmailText,
  formal: EmailText,
  followUpDays: number | null,
): OutreachTemplate => ({
  id,
  channel: "email",
  name,
  description,
  subject: friendly.subject,
  body: `Hi {business} team,\n\n${friendly.main}\n\n${signOff(EMAIL_CLOSING.friendly)}\n\n${EMAIL_OPT_OUT.friendly}`,
  formal: {
    subject: formal.subject,
    body: `Dear {business} team,\n\n${formal.main}\n\n${signOff(EMAIL_CLOSING.formal)}\n\n${EMAIL_OPT_OUT.formal}`,
  },
  followUpDays,
});

/** A template with no subject, in both tones. */
const short = (
  id: TemplateId,
  channel: TemplateChannel,
  name: string,
  description: string,
  friendly: string,
  formal: string,
  followUpDays: number | null,
): OutreachTemplate => ({ id, channel, name, description, subject: null, body: friendly, formal: { subject: null, body: formal }, followUpDays });

const opener = {
  friendly: `{greeting}! {intro}. {message_pitch} ${POLITE_OPT_OUT.friendly}`,
  formal: `{greeting}. {intro}. {message_pitch} ${POLITE_OPT_OUT.formal}`,
};

const priceAnswer = {
  friendly: `If they ask how much it costs
It depends on what you need. {price_sentence} I'd send you a fixed quote first, so there are no surprises.`,
  formal: `If they ask how much it costs
It depends on what you need. {price_sentence} I would send you a fixed quote first, so there are no surprises.`,
};

export const DEFAULT_TEMPLATES: readonly OutreachTemplate[] = [
  email(
    "no_website",
    "No website",
    "For a business with a listing but no website of its own.",
    {
      subject: "A website for {business}",
      main: `I found {business} {found_on}{with_reviews}, but I couldn't find a website. A lot of people check a site before they call, so some may be picking a competitor they can find online.

I {service}. I can put together a quick one page mockup for {business} so you can see what a site could look like. If you like it, I'd build it for you.

Would you be up for a quick 10 minute call this week?`,
    },
    {
      subject: "A website for {business}",
      main: `I found {business} {found_on}{with_reviews}, but I could not find a website for the business. Many customers now look for a website before getting in touch, so some may be choosing a competitor they can find online.

I {service}. I can put together a quick one page mockup for {business} so you can see what a site could look like. If you like it, I would build it for you.

Would you be available for a brief 10 minute call this week?`,
    },
    3,
  ),
  email(
    "weak_site",
    "Weak or outdated website",
    "For a site with problems a visitor would notice.",
    {
      subject: "A quick note on the {business} website",
      main: `I found {business} {found_on} and had a look at your website. One thing stood out: {issue_1}. You can check it yourself in a minute, and it's the kind of thing that quietly costs a business enquiries.

A quick audit gives the site a website health of {website_health}.

I {service}. I put together a short review of your site with the details: {report_link}

Would it help if I walked you through it on a 10 minute call?`,
    },
    {
      subject: "A note on the {business} website",
      main: `I found {business} {found_on} and reviewed your website. One issue stood out: {issue_1}. It is quick to confirm, and it is the kind of problem that can quietly cost a business enquiries.

An audit gives the site a website health of {website_health}.

I {service}. I have prepared a short review of your site with the details: {report_link}

Would a 10 minute call to walk you through it be helpful?`,
    },
    3,
  ),
  email(
    "mobile",
    "Slow or broken on mobile",
    "When the site is slow or hard to use on a phone.",
    {
      subject: "{business} on a phone",
      main: `I found {business} {found_on} and opened your website on my phone. I noticed that {mobile_issue}. Most local searches happen on phones, so this is often where enquiries get lost.

I {service}. Here's a short review with what I found and how it could be fixed: {report_link}

Would you be up for a quick 10 minute call to go through it?`,
    },
    {
      subject: "The {business} website on a phone",
      main: `I found {business} {found_on} and viewed your website on a phone. I noticed that {mobile_issue}. Most local searches happen on phones, so this is often where enquiries are lost.

I {service}. I have prepared a short review with my findings and how they could be fixed: {report_link}

Would you be open to a brief 10 minute call to go through it?`,
    },
    3,
  ),
  email(
    "google",
    "Not showing on Google",
    "When the site is missing what Google needs to show it in local searches.",
    {
      subject: "Finding {business} on Google",
      main: `I found {business} {found_on} and had a look at your website. I noticed that {google_issue}. That can make it harder for Google to show you to people searching nearby.

I {service}. I put together a short review with the details: {report_link}

Would a 10 minute call this week be useful?`,
    },
    {
      subject: "Finding {business} on Google",
      main: `I found {business} {found_on} and reviewed your website. I noticed that {google_issue}. This can make it harder for Google to show your business to people searching nearby.

I {service}. I have prepared a short review with the details: {report_link}

Would a brief 10 minute call this week be useful?`,
    },
    3,
  ),
  email(
    "follow_up_1",
    "Follow up 1",
    "Three days after the first email, if there is no reply.",
    {
      subject: "Following up: {business} website",
      main: `Just following up on my note from earlier this week about your website.

The review is still here if you'd like a look: {report_link}

Would a short call later this week work for you?`,
    },
    {
      subject: "Following up: {business} website",
      main: `I am following up on my message from earlier this week about your website.

The review is still available if you would like to see it: {report_link}

Would a short call later this week suit you?`,
    },
    4,
  ),
  email(
    "follow_up_2",
    "Follow up 2",
    "A week after the first email, if there is still no reply.",
    {
      subject: "One more note for {business}",
      main: `I know you're busy, so this is my last follow up for now. If a better website is on your list this year, I'd be glad to help, starting with one small fix: {issue_1}.

Is this worth a quick chat, or should I check back in a few months?`,
    },
    {
      subject: "One more note for {business}",
      main: `I appreciate you are busy, so this will be my last follow up for now. If improving your website is a priority this year, I would be glad to help, starting with one small fix: {issue_1}.

Would a short conversation be worthwhile, or should I check back in a few months?`,
    },
    7,
  ),
  email(
    "breakup",
    "Breakup email",
    "The last email, when there has been no reply.",
    {
      subject: "Closing the loop",
      main: `I haven't heard back, so I won't keep writing. If you ever want a second pair of eyes on your website, just reply to this email and I'll be happy to help.

All the best to you and the team.`,
    },
    {
      subject: "Closing the loop",
      main: `As I have not heard back, I will not keep writing. If you would ever like a second opinion on your website, simply reply to this email and I will be glad to help.

Wishing you and the team all the best.`,
    },
    null,
  ),
  email(
    "reply",
    REPLY_NAME,
    "When a lead writes back: the mockup or review comes first, and the website is a paid project.",
    {
      subject: "Re: {business} website",
      main: `Thanks for getting back to me. {reply_offer}

{reply_question} Happy to do a short call if that's easier.`,
    },
    {
      subject: "Re: {business} website",
      main: `Thank you for getting back to me. {reply_offer}

{reply_question} I would also be happy to arrange a short call if that is easier.`,
    },
    3,
  ),
  email(
    "mockup",
    MOCKUP_NAME,
    "After a reply: the quick mockup you made, and the full site as a paid project.",
    {
      subject: "The mockup for {business}",
      main: `Here's the quick mockup I mentioned: {mockup_link}

If you like the direction, I can build the full site for you. Happy to talk through it on a short call. What do you think?`,
    },
    {
      subject: "The mockup for {business}",
      main: `Here is the quick mockup I mentioned: {mockup_link}

If you like the direction, I would be glad to build the full site for you. I would also be happy to talk it through on a short call. What do you think?`,
    },
    3,
  ),
  short(
    "message_opener",
    "message",
    "Short opener",
    "A first WhatsApp or text message, under 300 characters.",
    opener.friendly,
    opener.formal,
    3,
  ),
  short(
    "message_follow_up",
    "message",
    "Follow up",
    "A few days after the opener, if there is no reply.",
    `{greeting}! Just checking you saw my earlier message about {business}. Happy to send more detail or answer any questions. ${POLITE_OPT_OUT.friendly} {sender_first_name}`,
    `{greeting}. I am following up on my earlier message about {business}. I would be happy to share more detail or answer any questions. ${POLITE_OPT_OUT.formal} {sender_name}`,
    null,
  ),
  short(
    "message_reply",
    "message",
    REPLY_NAME,
    "When a lead writes back: the mockup or review comes first, and the website is a paid project. Under 300 characters.",
    `{greeting}! Thanks for getting back to me. {reply_offer} {reply_question} ${NO_PRESSURE.friendly}`,
    `{greeting}. Thank you for your reply. {reply_offer} {reply_question} ${NO_PRESSURE.formal}`,
    3,
  ),
  short(
    "message_mockup",
    "message",
    MOCKUP_NAME,
    "After a reply: the quick mockup you made, and the full site as a paid project. Under 300 characters.",
    `{greeting}! Here's the quick mockup I mentioned: {mockup_link} If you like the direction, I can build the full site for you. Happy to talk through it on a short call.`,
    `{greeting}. Here is the quick mockup I mentioned: {mockup_link} If you like the direction, I would be glad to build the full site for you. Happy to talk it through on a short call.`,
    3,
  ),
  short(
    "social_dm",
    "social",
    "Direct message",
    "A first message on the business's Instagram or Facebook page, under 300 characters.",
    opener.friendly,
    opener.formal,
    3,
  ),
  short(
    "form_message",
    "form",
    "Contact form message",
    "For the contact form on their website: no subject line, short and polite.",
    `Hi there,

{intro}. {message_pitch}

{sender_first_name} · {portfolio_link}

${POLITE_OPT_OUT.friendly}`,
    `Hello,

{intro}. {message_pitch}

{sender_name} · {portfolio_link}

${POLITE_OPT_OUT.formal}`,
    5,
  ),
  short(
    "call_script",
    "call",
    "Call script",
    "A short call: the opener, why you're calling, a question, the offer, asking for a short meeting and the common answers.",
    `Opening
{greeting}, is this {business}? {intro}. I'll be quick. Have you got a minute?

Why I'm calling
{call_reason}

A question for them
How do most of your new customers find you at the moment?

The offer
{call_offer}

Ask for a short meeting
Could we do a quick 15 minute call or meeting this week to go through it? Would Tuesday or Thursday suit you better?

${priceAnswer.friendly}

If they say "send me an email"
Of course. What's the best email for you? I'll send it over today and give you a quick call later in the week, so you don't have to chase me.

If they say they're not interested
No problem at all, thanks for your time. Would it be OK if I sent you my details, in case they're useful later?`,
    `Opening
{greeting}, is this {business}? {intro}. I will be brief. Do you have a moment?

Why I'm calling
{call_reason}

A question for them
How do most of your new customers find you at present?

The offer
{call_offer}

Ask for a short meeting
Would you be available for a 15 minute call or meeting this week to go through it? Would Tuesday or Thursday suit you better?

${priceAnswer.formal}

If they say "send me an email"
Of course. Which email address is best? I will send it today and follow up with a short call later in the week.

If they say they are not interested
That is no problem at all, thank you for your time. Would it be all right if I emailed you my details, in case they are useful later?`,
    2,
  ),
  short(
    "walk_in",
    "visit",
    "Walk in script",
    "30 seconds at the counter: who you are, the offer and two common answers. Go when it's quiet.",
    `Opening
{greeting}! Is the owner or manager in? {intro}. I won't keep you, it's thirty seconds.

Why I'm here
{call_reason}

The offer
{call_offer}

${priceAnswer.friendly}

If they say they're not interested
No problem at all, thanks for your time. Can I leave my details in case they're useful later?`,
    `Opening
{greeting}. May I speak with the owner or manager? {intro}. I will only take thirty seconds of your time.

Why I'm here
{call_reason}

The offer
{call_offer}

${priceAnswer.formal}

If they say they are not interested
That is no problem at all, thank you for your time. May I leave my details in case they are useful later?`,
    2,
  ),
];

export const TEMPLATE_BY_ID = Object.fromEntries(DEFAULT_TEMPLATES.map((t) => [t.id, t])) as Record<TemplateId, OutreachTemplate>;
