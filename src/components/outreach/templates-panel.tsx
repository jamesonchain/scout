"use client";

import { Camera, Check, Copy, FileText, Info, Lock, Mail, MessageCircle, MessagesSquare, Navigation, Phone, RotateCcw, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { unlockLeadAction } from "@/app/(app)/leads/template-actions";
import { UpgradeSheet } from "@/components/billing/upgrade-sheet";
import { SendYourselfNote } from "@/components/outreach/send-yourself-note";
import { useTemplateDrafts } from "@/components/outreach/template-drafts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { routes } from "@/config/routes";
import {
  MESSAGE_LIMIT,
  SHORT_CHANNELS,
  TEMPLATE_CHANNELS,
  TEMPLATE_TONE_LABELS,
  TEMPLATE_TONES,
  type TemplateChannel,
  type TemplateId,
} from "@/config/templates";
import { availableChannels, bestChannel, canMessage, type LeadPhone, mayUseWhatsApp, noEmailNote } from "@/lib/outreach/channels";
import { directionsUrl, socialMessageUrl, telUrl, whatsappUrl } from "@/lib/outreach/links";
import { buildMailto } from "@/lib/outreach/mailto";
import { SMS_STOP_LINE, smsNeedsStop, smsText } from "@/lib/outreach/sms-opt-out";
import { cn } from "@/lib/utils";

/** A phone number the lead can be reached on, with its WhatsApp level. */
export type { LeadPhone };

/** The business's own Instagram or Facebook page, to message it there. */
export type LeadSocial = { network: "instagram" | "facebook"; url: string };

const SOCIAL_BUTTONS = {
  instagram: { label: "Message on Instagram", icon: Camera },
  facebook: { label: "Message on Facebook", icon: MessagesSquare },
} as const;

/** Channels read aloud, not sent. */
const SCRIPT_CHANNELS: TemplateChannel[] = ["call", "visit"];


/** What a blank detail means, in words, for the "left out" note. */
const MISSING_WORDS: Record<string, string> = {
  mockup_link: "the mockup link (make one from the lead's menu)",
  issue_1: "the scan's issues",
  issue_2: "a second scan issue",
  mobile_issue: "the scan's issues",
  google_issue: "the scan's issues",
  report_link: "the report link",
  city: "the city",
  niche: "the niche",
  business: "the business name",
  sender_name: "your name",
  sender_first_name: "your name",
  intro: "your name",
  message_pitch: "the offer",
  service: "what you do",
  offer_line: "the offer",
  message_offer: "the offer",
  call_offer: "the offer",
};

function useCopied() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1_500);
      return true;
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.");
      return false;
    }
  };
  return { copied, copy };
}

/**
 * The lead's outreach, written from Scout's templates. Only the channels
 * Scout found are offered, and it opens on the best one: email, WhatsApp, a
 * call, an Instagram or Facebook message, the contact form, a visit. Pick a
 * template (the one that fits this lead is marked), edit the filled text,
 * then open it in the right app, or copy it. Each send is logged with a
 * suggested follow up. Scout never sends anything itself.
 */
export function TemplatesPanel({
  leadId,
  emails,
  phones,
  socials = [],
  forms = [],
  visit = null,
  locked,
  unreachable = false,
  chain = null,
  blocked,
  senderIncomplete,
  reportPending,
}: {
  leadId: string;
  emails: string[];
  phones: LeadPhone[];
  socials?: LeadSocial[];
  /** The business's own contact form pages. */
  forms?: string[];
  /** Where the business is, for directions and a walk in visit; null without an address. */
  visit?: { name: string; address: string } | null;
  /** A business with no website that hasn't been unlocked with a credit yet. */
  locked: boolean;
  /** Scout looked and found no way to reach the business, so unlocking it costs nothing. */
  unreachable?: boolean;
  /** The chain or franchise this business is a branch of: unlocking it costs nothing either. */
  chain?: string | null;
  blocked: string | null;
  senderIncomplete: boolean;
  reportPending: boolean;
}) {
  const drafts = useTemplateDrafts();
  const facts = { emails: emails.length, phones, socials, forms: forms.length, hasAddress: visit !== null };
  const available = availableChannels(facts);
  const best = bestChannel(facts);
  const note = noEmailNote(facts);
  const [picked, setChannel] = useState<TemplateChannel | null>(best);
  const [to, setTo] = useState(emails[0] ?? "");
  // Messages go to the published WhatsApp number first, then any number that can take a text.
  const [phoneIndex, setPhoneIndex] = useState(() => {
    const confirmed = phones.findIndex((p) => p.whatsapp === "confirmed" && p.international);
    return confirmed >= 0 ? confirmed : Math.max(0, phones.findIndex(canMessage));
  });
  const { copied, copy } = useCopied();
  const ids = useId();

  if (blocked) {
    return (
      <p role="status" className="rounded-lg border px-4 py-6 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{blocked}</span> is on your do not contact list, so Scout won&apos;t offer
        templates for this business.
      </p>
    );
  }
  if (locked) return <UnlockLead leadId={leadId} free={unreachable ? "unreachable" : chain ? "chain" : null} chain={chain} />;
  if (!drafts) return null;
  const channel = picked && available.includes(picked) ? picked : best;
  if (!channel) {
    return (
      <p role="status" className="rounded-lg border px-4 py-6 text-sm text-muted-foreground">
        Scout found no email, phone, social page, contact form or address for this business, so there is nothing to send yet.
      </p>
    );
  }

  const options = drafts.templates.filter((t) => t.channel === channel);
  const selectedId = drafts.selected[channel];
  const draft = drafts.draft(selectedId);
  const phone = phones[phoneIndex] ?? null;
  const missing = [...new Set(draft.missing.map((token) => MISSING_WORDS[token] ?? token))];
  const fullEmail = draft.subject ? `Subject: ${draft.subject}\n\n${draft.body}` : draft.body;
  // A plain SMS to the US, Canada, the UK, Australia or New Zealand ends with "Reply STOP"; WhatsApp never does.
  const sms = smsText(draft.body, drafts.countryCode);
  const stopLine = channel === "message" && smsNeedsStop(drafts.countryCode);
  const counted = channel === "message" ? Math.max(draft.body.length, sms.length) : draft.body.length;

  return (
    <div className="page-in flex flex-col gap-4 rounded-lg border p-4">
      {note ? (
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {note}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div role="group" aria-label="Channel" className="inline-flex w-fit rounded-md border p-0.5">
          {available.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={c === channel}
              onClick={() => setChannel(c)}
              className={cn(
                "min-h-9 rounded-[5px] px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                c === channel ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {c === "message" && !mayUseWhatsApp(facts) ? "SMS" : TEMPLATE_CHANNELS[c]}
            </button>
          ))}
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 sm:w-[21rem]">
          <Label htmlFor={`${ids}-template`}>Template</Label>
          <Select value={selectedId} onValueChange={(id) => drafts.select(channel, id as TemplateId)}>
            <SelectTrigger id={`${ids}-template`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                  {t.id === drafts.recommended[channel] ? " · Recommended" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-xs text-muted-foreground">{draft.template.description}</p>
        {draft.hasTones ? (
          <div role="group" aria-label="Tone" className="inline-flex w-fit rounded-md border p-0.5">
            {TEMPLATE_TONES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={t === drafts.tone}
                title={TEMPLATE_TONE_LABELS[t].description}
                onClick={() => drafts.setTone(t)}
                className={cn(
                  "min-h-8 rounded-[5px] px-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  t === drafts.tone ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {TEMPLATE_TONE_LABELS[t].label}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Your saved version, used in both tones.</p>
        )}
      </div>

      {channel === "email" ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${ids}-to`}>To</Label>
          {emails.length > 1 ? (
            <Select value={to} onValueChange={setTo}>
              <SelectTrigger id={`${ids}-to`} className="w-full sm:w-80">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {emails.map((email) => (
                  <SelectItem key={email} value={email}>
                    {email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input id={`${ids}-to`} value={to} onChange={(e) => setTo(e.target.value)} placeholder="No email found: type one, or leave it blank" className="sm:w-80" />
          )}
        </div>
      ) : channel === "message" && phones.length > 1 ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${ids}-phone`}>To</Label>
          <Select value={String(phoneIndex)} onValueChange={(v) => setPhoneIndex(Number(v))}>
            <SelectTrigger id={`${ids}-phone`} className="w-full sm:w-80">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {phones.map((p, i) =>
                canMessage(p) ? (
                  <SelectItem key={p.label} value={String(i)}>
                    {p.label}
                    {p.whatsapp === "confirmed" ? " · WhatsApp" : p.whatsapp === "possible" ? " · WhatsApp not confirmed" : ""}
                  </SelectItem>
                ) : null,
              )}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {draft.template.subject !== null ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${ids}-subject`}>Subject</Label>
          <Input id={`${ids}-subject`} value={draft.subject} onChange={(e) => drafts.edit(selectedId, { subject: e.target.value })} />
        </div>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`${ids}-body`}>{SCRIPT_CHANNELS.includes(channel) ? "Script" : "Message"}</Label>
          {draft.edited ? (
            <Button type="button" variant="ghost" size="xs" onClick={() => drafts.discardEdits(selectedId)}>
              <RotateCcw aria-hidden="true" />
              Undo my edits
            </Button>
          ) : null}
        </div>
        <Textarea
          id={`${ids}-body`}
          value={draft.body}
          onChange={(e) => drafts.edit(selectedId, { body: e.target.value })}
          rows={SHORT_CHANNELS.includes(channel) ? 5 : 14}
          aria-describedby={`${ids}-body-note`}
          className="text-sm leading-6"
        />
        <p id={`${ids}-body-note`} className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>
            {missing.length > 0
              ? `Left out a paragraph that needs ${missing.join(" and ")}, which Scout doesn't have for this lead.`
              : reportPending && !SCRIPT_CHANNELS.includes(channel)
                ? "Creating the report link…"
                : "Filled with this lead's details. Edit anything before you send."}
          </span>
          {SHORT_CHANNELS.includes(channel) ? (
            <span className={cn("num", counted > MESSAGE_LIMIT && "text-warning")}>
              {counted}/{MESSAGE_LIMIT}
            </span>
          ) : null}
        </p>
        {stopLine ? (
          <p className="text-xs text-muted-foreground">
            WhatsApp sends it as written. Copied as an SMS, the last line becomes “{SMS_STOP_LINE}”, which text message rules in this
            business&apos;s country ask for.
          </p>
        ) : null}
      </div>

      {senderIncomplete ? (
        <div role="note" className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning-subtle px-3 py-2.5 text-sm text-foreground">
          <UserRound className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
          <p>
            <span className="font-medium">Complete your sender profile before you copy this.</span>{" "}
            {drafts.intro ? <>Right now it introduces you as “{drafts.intro}”. </> : null}
            <Link href={`${routes.settingsOutreach}#sender-profile`} className="font-medium underline underline-offset-2">
              Add your role, studio and city
            </Link>{" "}
            so it sounds like you.
          </p>
        </div>
      ) : null}

      <div data-mobile-sticky-actions="" className="flex flex-wrap gap-2">
        {channel === "email" ? (
          <>
            <Button asChild>
              <a
                href={buildMailto({ to: to || null, subject: draft.subject, body: draft.body })}
                onClick={() => drafts.logUse(selectedId, "email_open")}
              >
                <Mail aria-hidden="true" />
                Open in email app
              </a>
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                if (await copy("email", fullEmail)) drafts.logUse(selectedId, "email_copy");
              }}
            >
              {copied === "email" ? <Check className="pop-in text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied === "email" ? "Copied" : "Copy"}
            </Button>
          </>
        ) : channel === "message" ? (
          <>
            {phone?.international && phone.whatsapp === "confirmed" ? (
              <Button asChild>
                <a
                  href={whatsappUrl(phone.international, draft.body)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => drafts.logUse(selectedId, "whatsapp")}
                >
                  <MessageCircle aria-hidden="true" />
                  Open in WhatsApp
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </Button>
            ) : phone?.international && phone.whatsapp === "possible" ? (
              <>
                <Button asChild>
                  <a href={telUrl(phone.international)}>
                    <Phone aria-hidden="true" />
                    Call <span className="num">{phone.label}</span>
                  </a>
                </Button>
                <Button asChild variant="outline">
                  <a
                    href={whatsappUrl(phone.international, draft.body)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => drafts.logUse(selectedId, "whatsapp")}
                  >
                    <MessageCircle aria-hidden="true" />
                    Try WhatsApp
                    <span className="sr-only"> (not confirmed, opens in a new tab)</span>
                  </a>
                </Button>
              </>
            ) : null}
            <Button
              variant="outline"
              onClick={async () => {
                if (await copy("sms", sms)) drafts.logUse(selectedId, "sms_copy");
              }}
            >
              {copied === "sms" ? <Check className="pop-in text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied === "sms" ? "Copied" : "Copy SMS text"}
            </Button>
          </>
        ) : channel === "social" ? (
          <>
            {socials.map((social) => {
              const { label, icon: Icon } = SOCIAL_BUTTONS[social.network];
              return (
                <Button key={social.url} asChild>
                  <a
                    href={socialMessageUrl(social.network, social.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      void copy(social.network, draft.body).then((ok) => ok && drafts.logUse(selectedId, social.network));
                    }}
                  >
                    <Icon aria-hidden="true" />
                    {label}
                    <span className="sr-only"> (copies the message and opens the chat in a new tab)</span>
                  </a>
                </Button>
              );
            })}
            <Button variant="outline" onClick={() => void copy("dm", draft.body)}>
              {copied === "dm" ? <Check className="pop-in text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied === "dm" ? "Copied" : "Copy message"}
            </Button>
          </>
        ) : channel === "form" ? (
          <>
            {forms.map((form) => (
              <Button key={form} asChild>
                <a
                  href={form}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    void copy("form", draft.body).then((ok) => ok && drafts.logUse(selectedId, "form"));
                  }}
                >
                  <FileText aria-hidden="true" />
                  Open contact form
                  <span className="sr-only"> (copies the message and opens their form in a new tab)</span>
                </a>
              </Button>
            ))}
            <Button variant="outline" onClick={() => void copy("form-copy", draft.body)}>
              {copied === "form-copy" ? <Check className="pop-in text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied === "form-copy" ? "Copied" : "Copy message"}
            </Button>
          </>
        ) : channel === "visit" && visit ? (
          <>
            <Button asChild>
              <a href={directionsUrl(visit)} target="_blank" rel="noopener noreferrer">
                <Navigation aria-hidden="true" />
                Get directions
                <span className="sr-only"> (opens Google Maps in a new tab)</span>
              </a>
            </Button>
            <Button variant="outline" onClick={() => void copy("visit", draft.body)}>
              {copied === "visit" ? <Check className="pop-in text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied === "visit" ? "Copied" : "Copy script"}
            </Button>
          </>
        ) : (
          <>
            {phones.map((p) => (
              <Button key={p.label} asChild>
                <a href={telUrl(p.international ?? p.label)}>
                  <Phone aria-hidden="true" />
                  Call <span className="num">{p.label}</span>
                </a>
              </Button>
            ))}
            <Button variant="outline" onClick={() => void copy("call", draft.body)}>
              {copied === "call" ? <Check className="pop-in text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied === "call" ? "Copied" : "Copy script"}
            </Button>
          </>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {channel === "call"
          ? "After the call, log how it went in the outreach log below."
          : channel === "visit"
            ? "After the visit, log how it went in the outreach log below."
          : channel === "social"
            ? "Instagram and Facebook don't let a message be typed in for you, so Scout copies it and opens the chat: paste it and send."
            : channel === "form"
              ? "A website form can't be filled in from here, so Scout copies the message and opens the form: paste it and send."
          : phones.length === 0 && channel === "message"
            ? "Scout found no phone number for this business, so copy the text and send it however you reach them."
            : channel === "message" && phone && !phone.international
              ? "Scout couldn't add a country code to this number, so WhatsApp is off. Copy the text instead."
              : channel === "message" && phone?.whatsapp === "confirmed"
                ? `WhatsApp found ${phone.foundOn ?? "from the business"}. Opening or copying adds it to the outreach log with a suggested follow up.`
                : channel === "message" && phone?.whatsapp === "possible"
                  ? "WhatsApp may work, not confirmed: this is a mobile number, but the business doesn't list WhatsApp. Calling is the surer way."
                  : channel === "message"
                    ? "The business doesn't list WhatsApp, so text or call instead. Opening or copying adds it to the outreach log."
                    : "Opening or copying adds it to the outreach log with a suggested follow up."}{" "}
        <Link href={routes.helpArticle("cold-email")} className="underline underline-offset-2 hover:text-foreground">
          Cold email rules
        </Link>{" "}
        by country.
      </p>
      <SendYourselfNote />
    </div>
  );
}

/**
 * A business with no website has nothing to scan, so outreach is what
 * unlocks it. One Scout found no way to reach, or a chain branch, unlocks for free.
 */
function UnlockLead({
  leadId,
  free,
  chain,
}: {
  leadId: string;
  free: "unreachable" | "chain" | null;
  chain: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [noCredits, setNoCredits] = useState(false);
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border p-4">
      <div className="flex items-start gap-3">
        <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">Unlock this lead to use templates</p>
          <p className="text-sm text-muted-foreground">
            {free === "unreachable"
              ? "Scout found no email, phone or social page for this business, so unlocking it is free. You can still visit them in person."
              : free === "chain"
                ? `This is a branch of ${chain}, a chain with its own marketing team, so unlocking it is free. Pitches rarely reach anyone who can say yes.`
                : "This business has no website, so there is nothing to scan. Unlocking it for outreach uses 1 credit, once; templates, contacts and follow ups are free after that."}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={pending}
          onClick={() =>
            start(async () => {
              const result = await unlockLeadAction(leadId);
              if (result.ok) {
                router.refresh();
                return;
              }
              setNoCredits(Boolean(result.noCredits));
              toast.error(result.error);
            })
          }
        >
          {pending ? "Unlocking…" : free ? "Unlock at no cost" : "Unlock for 1 credit"}
        </Button>
        {noCredits ? (
          <UpgradeSheet open={noCredits} onOpenChange={setNoCredits} />
        ) : null}
      </div>
    </div>
  );
}
