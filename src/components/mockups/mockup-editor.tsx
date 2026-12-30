"use client";

import { ArrowDown, ArrowUp, Check, Copy, Download, Link2, Loader2, Mail, MessageCircle, ReceiptText, Save } from "lucide-react";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { moveToProposalAction, saveMockupAction, shareMockupAction, type MockupActionResult } from "@/app/(app)/leads/mockup-actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { routes } from "@/config/routes";
import type { MockupContent, MockupSectionKey } from "@/lib/mockups/types";
import { buildMailto } from "@/lib/outreach/mailto";
import { whatsappUrl } from "@/lib/outreach/links";
import { OUTREACH_CHANNELS, type OutreachChannelId } from "@/lib/validation/outreach-log";
import type { MockupEditorData } from "@/server/mockups/editor";
import { MockupPage } from "./mockup-page";

const SECTION_LABELS: Record<MockupSectionKey, string> = {
  services: "Services",
  about: "About",
  gallery: "Photos",
  reviews: "Reviews",
  hours: "Opening hours",
  contact: "Find us",
};

/** Must match MOCKUP_LINK_MARK on the server. */
const LINK_MARK = "{{mockup_link}}";

/**
 * Tweak a lead's mockup (headline, colors, which sections show and in what
 * order, the services) with a live preview, then share it as a link or a
 * PDF. Sharing saves it, logs it in the outreach log, and suggests the next
 * step: move the lead to Proposal and price the job.
 */
export function MockupEditor({ data }: { data: MockupEditorData }) {
  const ids = useId();
  const [content, setContent] = useState<MockupContent>(data.mockup.content);
  const [slug, setSlug] = useState(data.mockup.slug);
  const [shared, setShared] = useState(Boolean(data.mockup.sharedAt));
  const [channel, setChannel] = useState<OutreachChannelId>(data.channel);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"save" | "link" | "pdf" | "proposal" | null>(null);
  const [copied, setCopied] = useState<"link" | "message" | null>(null);
  const [atProposal, setAtProposal] = useState(data.atProposal);

  const set = <K extends keyof MockupContent>(key: K, value: MockupContent[K]) => setContent((c) => ({ ...c, [key]: value }));
  const link = slug ? `${data.origin}${routes.mockup(slug)}` : null;
  const withLink = (text: string) => text.replaceAll(LINK_MARK, link ?? "[the mockup link]");
  const message = channel === "email" ? data.messages.email : data.messages.message;

  function handle(result: MockupActionResult): result is Extract<MockupActionResult, { ok: true }> {
    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      toast.error(result.error);
      return false;
    }
    setErrors({});
    setSlug(new URL(result.url).pathname.split("/").pop() ?? null);
    return true;
  }

  async function copy(which: "link" | "message", text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      setTimeout(() => setCopied(null), 1_500);
      return true;
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.");
      return false;
    }
  }

  const run = (which: "save" | "link" | "pdf", task: () => Promise<void>) => {
    setBusy(which);
    startTransition(async () => {
      try {
        await task();
      } finally {
        setBusy(null);
      }
    });
  };

  const save = () =>
    run("save", async () => {
      const result = await saveMockupAction(data.lead.id, content);
      if (handle(result)) toast.success("Mockup saved.");
    });

  const share = (via: "link" | "pdf") =>
    run(via, async () => {
      const result = await shareMockupAction(data.lead.id, content, via, channel);
      if (!handle(result)) return;
      setShared(true);
      if (via === "link") {
        const copiedLink = await copy("link", result.url);
        toast.success(copiedLink ? "Link copied. Logged in the outreach log." : "Logged in the outreach log. The link is in the message below.");
      } else {
        window.location.assign(result.pdfUrl);
        toast.success("PDF downloading. Logged in the outreach log.");
      }
    });

  const moveSection = (index: number, by: -1 | 1) =>
    setContent((c) => {
      const sections = [...c.sections];
      const [moved] = sections.splice(index, 1);
      sections.splice(index + by, 0, moved!);
      return { ...c, sections };
    });

  const field = (key: string) => (errors[key] ? <p className="text-xs text-destructive">{errors[key]}</p> : null);

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-6">
        <section aria-labelledby={`${ids}-edit`} className="flex flex-col gap-4 rounded-lg border p-4">
          <h2 id={`${ids}-edit`} className="text-sm font-medium">
            Tweak it
          </h2>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${ids}-headline`}>Headline</Label>
            <Input id={`${ids}-headline`} value={content.headline} onChange={(e) => set("headline", e.target.value)} aria-invalid={Boolean(errors.headline)} />
            {field("headline")}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${ids}-sub`}>Line under the headline</Label>
            <Textarea id={`${ids}-sub`} rows={3} value={content.subheadline} onChange={(e) => set("subheadline", e.target.value)} aria-invalid={Boolean(errors.subheadline)} />
            {field("subheadline")}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${ids}-cta`}>Button</Label>
            <Input id={`${ids}-cta`} value={content.ctaLabel} onChange={(e) => set("ctaLabel", e.target.value)} aria-invalid={Boolean(errors.ctaLabel)} />
            {field("ctaLabel")}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${ids}-primary`}>Main color</Label>
              <Input id={`${ids}-primary`} type="color" value={content.primary} onChange={(e) => set("primary", e.target.value)} className="h-10 p-1" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${ids}-accent`}>Accent color</Label>
              <Input id={`${ids}-accent`} type="color" value={content.accent} onChange={(e) => set("accent", e.target.value)} className="h-10 p-1" />
            </div>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">Sections</legend>
            {content.sections.map((section, i) => (
              <div key={section.key} className="flex items-center gap-2">
                <Checkbox
                  id={`${ids}-section-${section.key}`}
                  checked={section.enabled}
                  onCheckedChange={(checked) =>
                    set(
                      "sections",
                      content.sections.map((s) => (s.key === section.key ? { ...s, enabled: checked === true } : s)),
                    )
                  }
                />
                <Label htmlFor={`${ids}-section-${section.key}`} className="flex-1 font-normal">
                  {section.key === "services" ? content.servicesTitle : SECTION_LABELS[section.key]}
                </Label>
                <Button type="button" size="icon-xs" variant="ghost" disabled={i === 0} onClick={() => moveSection(i, -1)} aria-label={`Move ${SECTION_LABELS[section.key]} up`}>
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  disabled={i === content.sections.length - 1}
                  onClick={() => moveSection(i, 1)}
                  aria-label={`Move ${SECTION_LABELS[section.key]} down`}
                >
                  <ArrowDown aria-hidden="true" />
                </Button>
              </div>
            ))}
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 text-sm font-medium">{content.servicesTitle}</legend>
            {content.services.map((service, i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <Input
                  aria-label={`Service ${i + 1} name`}
                  value={service.title}
                  onChange={(e) => set("services", content.services.map((s, j) => (j === i ? { ...s, title: e.target.value } : s)))}
                />
                <Input
                  aria-label={`Service ${i + 1} description`}
                  value={service.description}
                  onChange={(e) => set("services", content.services.map((s, j) => (j === i ? { ...s, description: e.target.value } : s)))}
                />
              </div>
            ))}
            {field(Object.keys(errors).find((k) => k.startsWith("services")) ?? "services")}
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${ids}-about`}>About</Label>
            <Textarea id={`${ids}-about`} rows={4} value={content.about} onChange={(e) => set("about", e.target.value)} />
          </div>
          <p className="text-xs text-muted-foreground">
            Text in [brackets] is a placeholder the business fills in. Scout never makes up reviews, prices or services.
          </p>
          <Button type="button" variant="outline" onClick={save} disabled={pending}>
            {busy === "save" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
            Save
          </Button>
        </section>

        <section aria-labelledby={`${ids}-share`} className="flex flex-col gap-4 rounded-lg border p-4">
          <h2 id={`${ids}-share`} className="text-sm font-medium">
            Share it
          </h2>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${ids}-channel`}>Sending it by</Label>
            <Select value={channel} onValueChange={(v) => setChannel(v as OutreachChannelId)}>
              <SelectTrigger id={`${ids}-channel`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(OUTREACH_CHANNELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => share("link")} disabled={pending}>
              {busy === "link" ? <Loader2 className="animate-spin" aria-hidden="true" /> : copied === "link" ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
              {copied === "link" ? "Copied" : "Copy link"}
            </Button>
            <Button type="button" variant="outline" onClick={() => share("pdf")} disabled={pending}>
              {busy === "pdf" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
              Download PDF
            </Button>
          </div>
          {link ? (
            <p className="truncate text-xs text-muted-foreground">
              <a href={link} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                {link}
              </a>
            </p>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${ids}-message`}>Message to send with it</Label>
            <Textarea id={`${ids}-message`} rows={6} readOnly value={withLink(message.body)} className="text-sm" />
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" disabled={!link} onClick={() => void copy("message", withLink(message.body))}>
                {copied === "message" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                {copied === "message" ? "Copied" : "Copy message"}
              </Button>
              {link && channel === "whatsapp" && data.whatsapp ? (
                <Button asChild size="sm" variant="outline">
                  <a href={whatsappUrl(data.whatsapp, withLink(data.messages.message.body))} target="_blank" rel="noopener noreferrer">
                    <MessageCircle aria-hidden="true" />
                    Open in WhatsApp
                  </a>
                </Button>
              ) : null}
              {link && channel === "email" && data.email ? (
                <Button asChild size="sm" variant="outline">
                  <a href={buildMailto({ to: data.email, subject: data.messages.email.subject ?? "", body: withLink(data.messages.email.body) })}>
                    <Mail aria-hidden="true" />
                    Open in email app
                  </a>
                </Button>
              ) : null}
            </div>
            {!link ? <p className="text-xs text-muted-foreground">Copy the link first, and the message fills it in.</p> : null}
          </div>
        </section>

        {shared ? (
          <section aria-labelledby={`${ids}-next`} className="flex flex-col gap-3 rounded-lg border border-success/40 bg-success/5 p-4">
            <h2 id={`${ids}-next`} className="text-sm font-medium">
              Mockup shared. Next, send a proposal
            </h2>
            <p className="text-sm text-muted-foreground">Move the lead to Proposal and price the job while the idea is fresh.</p>
            <div className="flex flex-wrap gap-2">
              {atProposal ? null : (
                <Button
                  type="button"
                  disabled={busy === "proposal"}
                  onClick={() => {
                    setBusy("proposal");
                    void moveToProposalAction(data.lead.id).then((result) => {
                      setBusy(null);
                      if (!result.ok) return void toast.error(result.error);
                      setAtProposal(true);
                      toast.success("Moved to Proposal.");
                    });
                  }}
                >
                  {busy === "proposal" ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
                  Move to Proposal
                </Button>
              )}
              <Button asChild variant={atProposal ? "default" : "outline"}>
                <Link href={routes.leadQuote(data.lead.id)}>
                  <ReceiptText aria-hidden="true" />
                  Price this job
                </Link>
              </Button>
            </div>
          </section>
        ) : null}
      </div>

      <section aria-label="Preview" className="min-w-0">
        <div className="overflow-hidden rounded-xl border shadow-sm">
          <MockupPage kind={data.mockup.kind} content={content} facts={data.mockup.facts} idPrefix="preview" />
        </div>
      </section>
    </div>
  );
}
