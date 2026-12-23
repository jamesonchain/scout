"use client";

import { ArrowRight, Copy, Check } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { BeforeAfterSlider } from "@/components/reports/before-after-slider";
import { CategoryBars } from "@/components/scores/category-bars";
import { ScoreBadge } from "@/components/scores/score-badge";
import { ScoreRing } from "@/components/scores/score-ring";
import { SCORE_CATEGORIES, SEVERITY_LABELS } from "@/config/score-categories";
import { useCountUp } from "@/hooks/use-count-up";
import type { DemoLead as DemoLeadData } from "@/lib/samples";
import { ExampleBadge } from "@/components/marketing/example-badge";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "score", label: "Score" },
  { id: "issues", label: "Issues" },
  { id: "redesign", label: "Redesign" },
  { id: "pitch", label: "Pitch" },
] as const;
type StepId = (typeof STEPS)[number]["id"];

const TONES = ["friendly", "direct", "expert"] as const;
type Tone = (typeof TONES)[number];

const severityClasses = {
  critical: "bg-danger text-danger-foreground",
  high: "bg-danger-subtle text-danger",
  medium: "bg-warning-subtle text-warning",
  low: "bg-muted text-muted-foreground",
} as const;

/** Arrow keys move between tabs; Home and End jump to the ends. */
function useRovingTabs<T extends string>(ids: readonly T[], active: T, onChange: (id: T) => void) {
  const refs = useRef(new Map<T, HTMLButtonElement>());
  const onKeyDown = (event: KeyboardEvent) => {
    const index = ids.indexOf(active);
    const next =
      event.key === "ArrowRight"
        ? ids[(index + 1) % ids.length]
        : event.key === "ArrowLeft"
          ? ids[(index - 1 + ids.length) % ids.length]
          : event.key === "Home"
            ? ids[0]
            : event.key === "End"
              ? ids[ids.length - 1]
              : null;
    if (!next) return;
    event.preventDefault();
    onChange(next);
    refs.current.get(next)?.focus();
  };
  const register = (id: T) => (node: HTMLButtonElement | null) => {
    if (node) refs.current.set(id, node);
    else refs.current.delete(id);
  };
  return { onKeyDown, register };
}

function ScoreStep({ lead }: { lead: DemoLeadData }) {
  // The score counts up the first time the demo scrolls into view, and again for each lead picked.
  const { ref, value } = useCountUp<HTMLDivElement>(lead.opportunityScore);
  return (
    <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
      <div ref={ref} className="flex flex-col items-center gap-2">
        <ScoreRing score={lead.opportunityScore} display={value} />
        <p className="text-center text-xs text-muted-foreground">Opportunity Score</p>
      </div>
      <CategoryBars scores={lead.categoryScores} />
    </div>
  );
}

function IssuesStep({ lead }: { lead: DemoLeadData }) {
  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-2">
        {lead.issues.map((issue) => (
          <li key={issue.title} className="rounded-md border bg-background p-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={cn("rounded px-1.5 py-0.5 font-medium", severityClasses[issue.severity])}>
                {SEVERITY_LABELS[issue.severity]}
              </span>
              <span className="text-muted-foreground">{SCORE_CATEGORIES[issue.category].label}</span>
            </div>
            <p className="mt-1.5 text-sm font-medium">{issue.title}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{issue.fix}</p>
          </li>
        ))}
      </ol>
      {lead.issueCount > lead.issues.length ? (
        <p className="text-xs text-muted-foreground">
          <span className="num">{lead.issueCount - lead.issues.length}</span> more in the full report.
        </p>
      ) : null}
    </div>
  );
}

function RedesignStep({ lead }: { lead: DemoLeadData }) {
  if (!lead.redesign) return <p className="text-sm text-muted-foreground">This lead has no redesign preview.</p>;
  return (
    <div className="flex flex-col gap-2">
      <BeforeAfterSlider beforeSrc={lead.desktop} afterSrc={lead.redesign} accent={lead.primary} />
      <p className="text-xs text-muted-foreground">
        Drawn by Scout in the business&apos;s own colors from its real services. Drag to compare.
      </p>
    </div>
  );
}

function PitchStep({ lead }: { lead: DemoLeadData }) {
  const [tone, setTone] = useState<Tone>("friendly");
  const [copied, setCopied] = useState(false);
  const groupId = useId();
  if (!lead.email) return <p className="text-sm text-muted-foreground">No drafts for this lead.</p>;
  const body = lead.email[tone];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="radiogroup" aria-labelledby={groupId} className="inline-flex rounded-md border p-0.5 text-xs">
          <span id={groupId} className="sr-only">
            Tone
          </span>
          {TONES.map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={tone === value}
              onClick={() => setTone(value)}
              className={cn(
                "rounded-[4px] px-2.5 py-1 font-medium capitalize transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                tone === value ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {value}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(body).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            });
          }}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs font-medium hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="rounded-md border bg-background">
        <p className="border-b px-3 py-2 text-sm">
          <span className="text-muted-foreground">Subject: </span>
          {lead.email.subject}
        </p>
        <pre
          tabIndex={0}
          aria-label="Email body"
          className="max-h-64 overflow-y-auto px-3 py-3 font-sans text-sm leading-6 whitespace-pre-wrap focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {body}
        </pre>
      </div>
      <p className="text-xs text-muted-foreground">Written by Scout from this audit. You send it yourself, from your own inbox.</p>
    </div>
  );
}

/**
 * A clickable walk through real Scout leads: pick a business, then step from
 * its score to the issues, the redesign preview and the drafted pitch. No
 * sign up, no network calls: everything comes from captured sample reports.
 */
export function DemoLead({ leads }: { leads: DemoLeadData[] }) {
  const [slug, setSlug] = useState(leads[0]?.slug);
  const [step, setStep] = useState<StepId>("score");
  const lead = leads.find((l) => l.slug === slug) ?? leads[0];
  const baseId = useId();
  const tabs = useRovingTabs(
    STEPS.map((s) => s.id),
    step,
    setStep,
  );
  if (!lead) return null;

  return (
    <div className="overflow-hidden rounded-[10px] border bg-card shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-2.5">
        <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <ExampleBadge />
          Interactive demo with example leads from real public sites
        </p>
        <p className="text-xs text-muted-foreground">No sign up needed</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)]">
        <div className="min-w-0 border-b md:border-r md:border-b-0">
          <p id={`${baseId}-leads`} className="px-4 pt-3 pb-1 text-xs font-medium text-muted-foreground">
            Leads
          </p>
          <ul aria-labelledby={`${baseId}-leads`} className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:overflow-visible">
            {leads.map((item) => (
              <li key={item.slug} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={item.slug === lead.slug}
                  onClick={() => {
                    setSlug(item.slug);
                    setStep("score");
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                    item.slug === lead.slug ? "bg-muted" : "hover:bg-muted/60",
                  )}
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="max-w-40 truncate text-sm font-medium">{item.name}</span>
                    <span className="truncate text-xs text-muted-foreground capitalize">
                      {item.niche} · {item.city}
                    </span>
                  </span>
                  <ScoreBadge score={item.opportunityScore} kind="opportunity" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
            <div className="min-w-0">
              <h3 className="flex min-w-0 items-center gap-2 font-medium">
                <span className="truncate">{lead.name}</span>
                <ExampleBadge />
              </h3>
              <p className="truncate text-xs text-muted-foreground">{lead.host}</p>
            </div>
            <div role="tablist" aria-label="Lead steps" className="flex gap-1" onKeyDown={tabs.onKeyDown}>
              {STEPS.map((item, index) => (
                <button
                  key={item.id}
                  ref={tabs.register(item.id)}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${item.id}`}
                  aria-selected={step === item.id}
                  aria-controls={`${baseId}-panel`}
                  tabIndex={step === item.id ? 0 : -1}
                  onClick={() => setStep(item.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                    step === item.id ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="num text-xs text-muted-foreground">{index + 1}</span>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div
            id={`${baseId}-panel`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${step}`}
            tabIndex={0}
            className="min-h-[340px] p-4 focus-visible:outline-none sm:p-5"
          >
            {step === "score" ? <ScoreStep lead={lead} /> : null}
            {step === "issues" ? <IssuesStep lead={lead} /> : null}
            {step === "redesign" ? <RedesignStep lead={lead} /> : null}
            {step === "pitch" ? <PitchStep key={lead.slug} lead={lead} /> : null}
          </div>
          <div className="mt-auto flex items-center justify-between gap-3 border-t px-4 py-3">
            <p className="text-xs text-muted-foreground">
              Step <span className="num">{STEPS.findIndex((s) => s.id === step) + 1}</span> of{" "}
              <span className="num">{STEPS.length}</span>
            </p>
            {step === "pitch" ? (
              <Link href={lead.reportPath} className="inline-flex items-center gap-1 text-sm font-medium hover:underline underline-offset-4">
                Open the full report <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setStep(STEPS[STEPS.findIndex((s) => s.id === step) + 1]!.id)}
                className="inline-flex items-center gap-1 text-sm font-medium hover:underline underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none rounded-sm"
              >
                Next: {STEPS[STEPS.findIndex((s) => s.id === step) + 1]!.label}
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
