"use client";

import { Check, Copy, ExternalLink, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { saveProposalAction, sendProposalAction } from "@/app/(app)/proposals/actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { ProposalScopeItem } from "@/db/schema";
import { formatCurrency } from "@/lib/quotes/currency";
import { centsToInput, parseMoneyInput } from "@/lib/money";
import { PROPOSAL_LIMITS, type ProposalFormInput } from "@/lib/proposals/schema";
import { canEditProposal, type ProposalStatus } from "@/lib/proposals/status";
import { ProposalStatusBadge } from "./proposal-status-badge";
import { newScopeRow, ScopeItemsEditor, type ScopeRow } from "./scope-items-editor";

export type EditorProposal = {
  id: string;
  status: ProposalStatus;
  title: string;
  summary: string | null;
  scopeItems: ProposalScopeItem[];
  timeline: string | null;
  terms: string | null;
  validDays: number;
  /** Lowercase ISO code, e.g. "usd" or "ngn". */
  currency: string;
  publicUrl: string;
  /** Already formatted on the server. */
  sentOn: string | null;
  expiresOn: string | null;
  acceptedBy: string | null;
  acceptedOn: string | null;
};

const toRows = (items: ProposalScopeItem[]): ScopeRow[] =>
  items.map((item) => ({
    ...newScopeRow(),
    title: item.title,
    description: item.description ?? "",
    price: item.priceCents > 0 ? centsToInput(item.priceCents) : "",
  }));

/** Build a proposal: scope, price, timeline and terms, then send its link. */
export function ProposalEditor({ proposal, businessName }: { proposal: EditorProposal; businessName: string }) {
  const router = useRouter();
  const editable = canEditProposal(proposal.status);
  const [title, setTitle] = useState(proposal.title);
  const [summary, setSummary] = useState(proposal.summary ?? "");
  const [items, setItems] = useState<ScopeRow[]>(() => toRows(proposal.scopeItems));
  const [timeline, setTimeline] = useState(proposal.timeline ?? "");
  const [terms, setTerms] = useState(proposal.terms ?? "");
  const [validDays, setValidDays] = useState(String(proposal.validDays));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, startSave] = useTransition();
  const [sending, startSend] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const touch = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setDirty(true);
  };

  const form = (): ProposalFormInput => ({
    title,
    summary,
    items: items.map((item) => ({ title: item.title, description: item.description, price: item.price.trim() || "0" })),
    timeline,
    terms,
    validDays,
  });

  const save = async (): Promise<boolean> => {
    const result = await saveProposalAction(proposal.id, form());
    if (!result.ok) {
      if (result.field) setErrors({ [result.field]: result.error });
      toast.error(result.error);
      return false;
    }
    setErrors({});
    setDirty(false);
    return true;
  };

  const onSave = () =>
    startSave(async () => {
      if (await save()) {
        toast.success("Proposal saved");
        router.refresh();
      }
    });

  const onSend = () =>
    startSend(async () => {
      if (dirty && !(await save())) return;
      const result = await sendProposalAction(proposal.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      await navigator.clipboard?.writeText(result.url).catch(() => undefined);
      toast.success("Proposal sent. The link is copied; paste it in your email to the client.");
      router.refresh();
    });

  useEffect(() => {
    if (!editable) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editable]);

  const total = items.reduce((sum, item) => sum + (parseMoneyInput(item.price) ?? 0), 0);
  const sent = proposal.status !== "draft";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <form
        ref={formRef}
        onSubmit={(e) => {
          e.preventDefault();
          if (editable) onSave();
        }}
        className="flex min-w-0 flex-col gap-6"
      >
        <FormField id="proposal-title" label="Title" error={errors.title}>
          <Input
            id="proposal-title"
            value={title}
            onChange={(e) => touch(setTitle)(e.target.value)}
            maxLength={PROPOSAL_LIMITS.title}
            disabled={!editable}
            aria-invalid={errors.title ? true : undefined}
            aria-describedby="proposal-title-error"
            className="text-base font-medium"
          />
        </FormField>
        <FormField
          id="proposal-summary"
          label="Summary"
          hint={`A few sentences for ${businessName}: the problem, and what you'll do about it.`}
          error={errors.summary}
        >
          <Textarea
            id="proposal-summary"
            value={summary}
            onChange={(e) => touch(setSummary)(e.target.value)}
            rows={4}
            maxLength={PROPOSAL_LIMITS.summary}
            disabled={!editable}
            aria-describedby="proposal-summary-hint proposal-summary-error"
          />
        </FormField>

        <section aria-labelledby="scope-heading" className="flex flex-col gap-3">
          <h2 id="scope-heading" className="text-sm font-medium">
            Scope and price
          </h2>
          <ScopeItemsEditor items={items} onChange={touch(setItems)} errors={errors} disabled={!editable} currency={proposal.currency} />
        </section>

        <FormField id="proposal-timeline" label="Timeline" error={errors.timeline}>
          <Input
            id="proposal-timeline"
            value={timeline}
            onChange={(e) => touch(setTimeline)(e.target.value)}
            placeholder="Four weeks from the deposit"
            maxLength={PROPOSAL_LIMITS.timeline}
            disabled={!editable}
            aria-describedby="proposal-timeline-error"
          />
        </FormField>
        <FormField id="proposal-terms" label="Terms" error={errors.terms}>
          <Textarea
            id="proposal-terms"
            value={terms}
            onChange={(e) => touch(setTerms)(e.target.value)}
            rows={6}
            maxLength={PROPOSAL_LIMITS.terms}
            disabled={!editable}
            aria-describedby="proposal-terms-error"
          />
        </FormField>
        <FormField
          id="proposal-valid-days"
          label="Open for"
          hint="Days the client has to accept, counted from when you send it."
          error={errors.validDays}
        >
          <div className="flex items-center gap-2">
            <Input
              id="proposal-valid-days"
              type="number"
              min={1}
              max={90}
              value={validDays}
              onChange={(e) => touch(setValidDays)(e.target.value)}
              disabled={!editable}
              aria-describedby="proposal-valid-days-hint proposal-valid-days-error"
              className="w-24 font-mono"
            />
            <span className="text-sm text-muted-foreground">days</span>
          </div>
        </FormField>

        {editable ? (
          <div className="flex items-center gap-3 border-t pt-6">
            <Button type="submit" variant="outline" disabled={saving || !dirty}>
              {saving ? <Spinner /> : null}
              Save
            </Button>
            <span className="text-xs text-muted-foreground">
              {dirty ? "Unsaved changes" : "All changes saved"} · <Kbd>⌘</Kbd> <Kbd>S</Kbd>
            </span>
          </div>
        ) : null}
      </form>

      <aside aria-label="Proposal status" className="lg:sticky lg:top-20 lg:self-start">
        <Card>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <ProposalStatusBadge status={proposal.status} />
              <span className="num text-xl font-semibold">{formatCurrency(total, proposal.currency)}</span>
            </div>
            {proposal.acceptedBy ? (
              <p className="text-sm">
                <Check className="mr-1 inline size-4 text-success" aria-hidden="true" />
                Accepted by <strong>{proposal.acceptedBy}</strong> on {proposal.acceptedOn}. The deal is marked won.
              </p>
            ) : proposal.status === "expired" ? (
              <p className="text-sm text-muted-foreground">This proposal expired on {proposal.expiresOn}.</p>
            ) : sent ? (
              <p className="text-sm text-muted-foreground">
                Sent {proposal.sentOn}. Open until {proposal.expiresOn}.
                {proposal.status === "viewed" ? " The client has opened it." : ""}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Sending makes the link live and moves the deal to Proposal. Scout doesn&apos;t email it; you do.
              </p>
            )}

            {proposal.status === "draft" ? (
              <Button onClick={onSend} disabled={sending}>
                {sending ? <Spinner /> : <Send aria-hidden="true" />}
                Send proposal
              </Button>
            ) : (
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  onClick={async () => {
                    await navigator.clipboard?.writeText(proposal.publicUrl).catch(() => undefined);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                >
                  {copied ? <Check className="text-success" aria-hidden="true" /> : <Copy aria-hidden="true" />}
                  {copied ? "Copied" : "Copy link"}
                </Button>
                <Button asChild variant="ghost">
                  <a href={proposal.publicUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink aria-hidden="true" />
                    View as client
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
