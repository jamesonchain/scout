"use client";

import { AlertTriangle, FileText, Mail, RefreshCw, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { chooseSubjectAction, generateOutreachAction } from "@/app/(app)/leads/outreach-actions";
import { markContactedAction } from "@/app/(app)/pipeline/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { FOLLOW_UP_DELAYS_DAYS, OUTREACH_TONES, type OutreachTone } from "@/config/outreach";
import { routes } from "@/config/routes";
import { DraftActions } from "./draft-actions";
import { DraftBody } from "./draft-body";
import { FollowUpCard } from "./follow-up-card";
import { type OutreachChannels, OtherChannels } from "./other-channels";
import { OutreachSkeleton } from "./outreach-skeleton";
import { SubjectPicker } from "./subject-picker";
import { ToneTabs } from "./tone-tabs";

type Draft = { id: string; subject: string; subjectOptions: string[]; body: string };

export type OutreachPanelData = {
  initial: Record<OutreachTone, Draft>;
  followUps: [Draft, Draft];
  /** Already formatted on the server, e.g. "2 hours ago". */
  written: string;
};

type Props = {
  leadId: string;
  outreach: OutreachPanelData | null;
  /** The prospect's email address when Scout found one. */
  recipient: string | null;
  aiConfigured: boolean;
  /** WhatsApp and social pages to send the same pitch through. */
  channels?: OutreachChannels;
  /** Signs the drafts; used to trim them for chat apps. */
  senderName?: string | null;
  /** False for a business with no website: the drafts pitch a first site. */
  hasWebsite?: boolean;
  /** Set when the business is on the do not contact list. */
  blocked?: string | null;
};

/** Write, edit, copy and open the lead's cold emails. Users send them from their own inbox. */
export function OutreachPanel({
  leadId,
  outreach,
  recipient,
  aiConfigured,
  channels,
  senderName = null,
  hasWebsite = true,
  blocked = null,
}: Props) {
  const router = useRouter();
  const [generating, startGenerate] = useTransition();
  const [drafts, setDrafts] = useState(outreach);
  const [tone, setTone] = useState<OutreachTone>("friendly");
  const [confirmOpen, setConfirmOpen] = useState(false);
  /** Why the AI writer failed, while the template can still stand in. */
  const [failure, setFailure] = useState<string | null>(null);
  const idPrefix = useId();

  const generate = (useTemplate = false) =>
    startGenerate(async () => {
      setConfirmOpen(false);
      const result = await generateOutreachAction(leadId, { useTemplate });
      if (!result.ok) {
        if (result.templateAvailable && !drafts) setFailure(result.error);
        else
          toast.error(result.error, {
            action: result.templateAvailable ? { label: "Use the template", onClick: () => generate(true) } : undefined,
          });
        return;
      }
      setFailure(null);
      toast.success(
        useTemplate
          ? "Template filled in with this lead's details. Edit it, then send from your inbox."
          : "Emails written. Pick a tone and a subject, then send from your inbox.",
      );
      router.refresh();
    });

  // Opening an email in the mail app is the best signal Scout gets that the
  // lead was contacted, so the deal moves forward on its own.
  const markContacted = () =>
    void markContactedAction(leadId).then((result) => {
      if (result.ok && result.moved) {
        toast.success("Moved to Contacted on your pipeline");
        router.refresh();
      }
    });

  if (generating) return <OutreachSkeleton />;

  if (blocked) {
    return (
      <div role="note" className="flex items-start gap-3 rounded-lg border px-4 py-4 text-sm">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <p>
          <span className="font-medium">On your do not contact list.</span>{" "}
          <span className="text-muted-foreground">
            {blocked} asked not to be contacted, so Scout won&apos;t write to this business.{" "}
            <Link href={routes.settingsOutreach} className="underline underline-offset-2 hover:text-foreground">
              Manage the list
            </Link>
          </span>
        </p>
      </div>
    );
  }

  if (!drafts) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed px-6 py-10 text-center">
        <div className="flex size-10 items-center justify-center rounded-lg bg-brand-subtle">
          <Mail className="size-5 text-brand" aria-hidden="true" />
        </div>
        <div className="flex max-w-md flex-col gap-1">
          <p className="font-medium">Write the first email</p>
          <p className="text-sm text-muted-foreground">
            {hasWebsite
              ? "Three first emails in different tones, two follow ups and five subject lines, built on this site's real issues and linking the audit report."
              : "Three first emails in different tones, two follow ups and five subject lines that offer this business its first website. Uses 1 credit the first time."}
          </p>
        </div>
        {failure ? (
          <div role="alert" className="flex max-w-md items-start gap-2 rounded-md border border-warning/40 bg-warning-subtle px-3 py-2 text-left text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
            <p>
              {failure} <span className="text-muted-foreground">You can still start from a ready made template with this lead&apos;s details.</span>
            </p>
          </div>
        ) : null}
        <div className="flex flex-wrap justify-center gap-2">
          {aiConfigured ? (
            <Button onClick={() => generate()} variant={failure ? "outline" : "default"}>
              <Mail aria-hidden="true" />
              {failure ? "Try the AI again" : "Write emails"}
            </Button>
          ) : null}
          {failure || !aiConfigured ? (
            <Button onClick={() => generate(true)}>
              <FileText aria-hidden="true" />
              Use the template
            </Button>
          ) : null}
        </div>
        {!aiConfigured ? (
          <p className="text-xs text-muted-foreground">AI writing turns on once AI_API_KEY is set. The template uses this lead&apos;s real details.</p>
        ) : null}
      </div>
    );
  }

  const current = drafts.initial[tone];
  const toneLabel = OUTREACH_TONES.find((t) => t.id === tone)?.label ?? "";

  const setInitialBody = (body: string) =>
    setDrafts((d) => (d ? { ...d, initial: { ...d.initial, [tone]: { ...d.initial[tone], body } } } : d));

  const setFollowUpBody = (index: 0 | 1, body: string) =>
    setDrafts((d) => {
      if (!d) return d;
      const followUps = [...d.followUps] as [Draft, Draft];
      followUps[index] = { ...followUps[index], body };
      return { ...d, followUps };
    });

  const applySubject = (subject: string) =>
    setDrafts((d) =>
      d
        ? {
            ...d,
            initial: {
              friendly: { ...d.initial.friendly, subject },
              direct: { ...d.initial.direct, subject },
              expert: { ...d.initial.expert, subject },
            },
            followUps: d.followUps.map((f) => ({ ...f, subject: `Re: ${subject}` })) as [Draft, Draft],
          }
        : d,
    );

  const chooseSubject = async (subject: string) => {
    const previous = current.subject;
    applySubject(subject);
    const result = await chooseSubjectAction(leadId, subject);
    if (!result.ok) {
      applySubject(previous);
      toast.error(result.error);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ToneTabs value={tone} onChange={setTone} idPrefix={idPrefix} />
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" disabled={!aiConfigured}>
              <RefreshCw aria-hidden="true" />
              Rewrite
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rewrite all emails?</DialogTitle>
              <DialogDescription>
                Scout writes a new set from the latest findings. Your edits to the current emails will be replaced.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Keep these</Button>
              </DialogClose>
              <Button onClick={() => generate()}>
                {generating ? <Spinner /> : <RefreshCw aria-hidden="true" />}
                Rewrite
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div
        role="tabpanel"
        id={`${idPrefix}-panel`}
        aria-labelledby={`${idPrefix}-tab-${tone}`}
        className="flex flex-col gap-4"
      >
        <p className="text-sm">
          <span className="text-muted-foreground">To: </span>
          {recipient ? (
            <span className="font-mono text-xs">{recipient}</span>
          ) : (
            <span className="text-muted-foreground">No email address found. Add one in your email app.</span>
          )}
        </p>
        <SubjectPicker options={current.subjectOptions} value={current.subject} onChange={chooseSubject} />
        <DraftBody
          key={`${tone}-${current.id}`}
          draftId={current.id}
          body={current.body}
          onChange={setInitialBody}
          label={`${toneLabel.toLowerCase()} first email`}
        />
        <DraftActions
          subject={current.subject}
          body={current.body}
          recipient={recipient}
          label="first email"
          onOpenEmail={markContacted}
        />
        {channels ? (
          <OtherChannels channels={channels} body={current.body} senderName={senderName} onOpen={markContacted} />
        ) : null}
      </div>

      <section aria-labelledby={`${idPrefix}-follow-ups`} className="flex flex-col gap-3">
        <h3 id={`${idPrefix}-follow-ups`} className="text-sm font-medium">
          Follow ups
        </h3>
        {drafts.followUps.map((draft, i) => (
          <FollowUpCard
            key={draft.id}
            index={i + 1}
            delayDays={FOLLOW_UP_DELAYS_DAYS[i]}
            draft={draft}
            recipient={recipient}
            onBodyChange={(body) => setFollowUpBody(i as 0 | 1, body)}
            onOpenEmail={markContacted}
          />
        ))}
      </section>

      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="mt-px size-4 shrink-0" aria-hidden="true" />
        <span>
          Written {drafts.written}. Send these one at a time from your own inbox; Scout never emails prospects.{" "}
          <Link href={routes.helpArticle("cold-email")} className="underline underline-offset-2 hover:text-foreground">
            Cold email rules
          </Link>
        </span>
      </p>
    </div>
  );
}
