"use client";

import { ArrowRight, Check, Flame, Loader2, Share2 } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/marketing/section-heading";
import { HealthRing } from "@/components/reports/health-ring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPlan } from "@/config/plans";
import { RATE_LIMITS } from "@/config/rate-limits";
import { routes } from "@/config/routes";
import { usePrefersReducedMotion } from "@/hooks/use-scene-active";
import { countUpValue } from "@/lib/count-up";
import { normalizeRoastUrl, roastVerdict, type RoastResponse } from "@/lib/roast";

/** What the roast is doing while it runs; each is a real part of the check. */
const STEPS = ["Loading the homepage", "Running a phone speed test", "Checking contact paths", "Checking HTTPS and links"];
const STEP_MS = 2600;
const COUNT_MS = 1100;

type State =
  | { kind: "idle" }
  | { kind: "loading"; host: string }
  | { kind: "done"; result: RoastResponse }
  | { kind: "error"; message: string };

/** Counts the ring up from 0 when a result arrives; instant for reduced motion. */
function useRingCount(target: number | null, reduced: boolean): number | undefined {
  const [value, setValue] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (target === null || reduced) return;
    let frame = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now;
      const elapsed = now - start;
      setValue(elapsed >= COUNT_MS ? undefined : countUpValue(target, elapsed, COUNT_MS));
      if (elapsed < COUNT_MS) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, reduced]);
  return value;
}

function ShareButton({ result }: { result: RoastResponse }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = `${window.location.origin}${routes.home}#roast`;
    const text = `Scout gave ${result.host} a website health of ${result.health}/100. Roast yours:`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "My website roast", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Share sheet closed or clipboard blocked: nothing to do.
    }
  }
  return (
    <Button type="button" variant="outline" onClick={share}>
      {copied ? <Check data-icon="inline-start" aria-hidden="true" /> : <Share2 data-icon="inline-start" aria-hidden="true" />}
      {copied ? "Copied" : "Share result"}
    </Button>
  );
}

/**
 * "Roast my website": paste any address and Scout checks that homepage the
 * way it checks every lead (page, phone speed, contact paths, HTTPS), then
 * shows its website health on an animated ring and its top three issues in
 * plain words. The result is real, for the site typed, and nothing is saved.
 */
export function RoastSection() {
  const trialLeads = getPlan("trial").credits;
  const reduced = usePrefersReducedMotion();
  const [address, setAddress] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const [step, setStep] = useState(0);
  const controller = useRef<AbortController | null>(null);
  const display = useRingCount(state.kind === "done" ? state.result.health : null, reduced);

  useEffect(() => {
    if (state.kind !== "loading") return;
    const timer = window.setInterval(() => setStep((current) => Math.min(current + 1, STEPS.length - 1)), STEP_MS);
    return () => window.clearInterval(timer);
  }, [state.kind]);

  useEffect(() => () => controller.current?.abort(), []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const url = normalizeRoastUrl(address);
    if (!url) {
      setState({ kind: "error", message: "Enter a website address, like example.com." });
      return;
    }
    controller.current?.abort();
    controller.current = new AbortController();
    setStep(0);
    setState({ kind: "loading", host: new URL(url).hostname.replace(/^www\./, "") });
    try {
      const response = await fetch("/api/roast", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
        signal: controller.current.signal,
      });
      const body = (await response.json().catch(() => null)) as (RoastResponse & { error?: string }) | null;
      if (!response.ok || !body || body.error) {
        setState({ kind: "error", message: body?.error ?? "The roast didn't finish. Please try again in a minute." });
        return;
      }
      setState({ kind: "done", result: body });
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      setState({ kind: "error", message: "We couldn't reach Scout. Check your connection and try again." });
    }
  }

  const loading = state.kind === "loading";

  return (
    <section id="roast" aria-labelledby="roast-heading" className="scroll-mt-20 border-t">
      <Container className="grid gap-10 py-16 md:py-24 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div className="flex flex-col gap-6">
          <SectionHeading
            id="roast-heading"
            eyebrow="Roast my website"
            title="How does your website score?"
            description="Paste any business's website. Scout loads the homepage, runs a phone speed test and checks it the way it checks every lead, then tells you what's costing it customers."
          />
          <form onSubmit={submit} className="flex flex-col gap-2" noValidate>
            <Label htmlFor="roast-url">Website address</Label>
            <div className="flex flex-col gap-2 md:flex-row">
              <Input
                id="roast-url"
                name="url"
                inputMode="url"
                autoComplete="url"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="yourbusiness.com"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                aria-invalid={state.kind === "error" ? true : undefined}
                aria-describedby="roast-hint"
                className="h-[52px] w-full md:h-10 md:flex-1"
              />
              <Button type="submit" variant="brand" size="lg" disabled={loading} className="h-[52px] w-full active:scale-[0.98] md:h-10 md:w-auto">
                {loading ? (
                  <Loader2 data-icon="inline-start" className="animate-spin" aria-hidden="true" />
                ) : (
                  <Flame data-icon="inline-start" aria-hidden="true" />
                )}
                {loading ? "Roasting" : "Roast it"}
              </Button>
            </div>
            <p id="roast-hint" className="text-xs text-muted-foreground">
              Free, {RATE_LIMITS.roastIp.limit} a day. Checks the homepage only, and nothing is saved.
            </p>
          </form>
        </div>

        <div className="roast-card relative flex min-h-80 flex-col gap-5 rounded-xl border bg-card p-6 shadow-sm sm:p-8" aria-live="polite">
          {state.kind === "idle" ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
              <div className="grid size-28 place-items-center rounded-full border-8 border-dashed border-muted text-3xl font-semibold text-muted-foreground" aria-hidden="true">
                ?
              </div>
              <p className="max-w-xs text-sm text-muted-foreground">Your website health and its top three issues show up here.</p>
            </div>
          ) : null}

          {loading ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
              <div className="roast-spinner size-28 rounded-full" aria-hidden="true" />
              <p className="text-sm font-medium">Roasting {state.host}</p>
              <p className="text-sm text-muted-foreground">{STEPS[step]}…</p>
              <p className="text-xs text-muted-foreground">Speed tests take up to half a minute.</p>
            </div>
          ) : null}

          {state.kind === "error" ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center" role="alert">
              <p className="text-sm font-medium">No roast this time</p>
              <p className="max-w-sm text-sm text-muted-foreground">{state.message}</p>
            </div>
          ) : null}

          {state.kind === "done" ? (
            <>
              <div className="flex flex-col items-center gap-4 md:flex-row md:items-center">
                <HealthRing score={state.result.health} display={display} size={112} />
                <div className="flex flex-col gap-1 text-center sm:text-left">
                  <p className="text-xs text-muted-foreground">{state.result.host}</p>
                  <p className="text-lg font-semibold tracking-tight text-balance">{roastVerdict(state.result.health)}</p>
                  {state.result.speedTested ? null : (
                    <p className="text-xs text-muted-foreground">The speed test didn&apos;t finish, so this reads the page only.</p>
                  )}
                </div>
              </div>
              {state.result.issues.length > 0 ? (
                <ol className="flex flex-col gap-3">
                  {state.result.issues.map((issue, index) => (
                    <li key={issue.title} className="roast-issue flex gap-3" style={{ "--i": index } as React.CSSProperties}>
                      <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-danger/10 text-xs font-semibold text-danger">
                        {index + 1}
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <p className="text-sm font-medium">{issue.title}</p>
                        <p className="text-sm text-muted-foreground">{issue.description}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted-foreground">No big issues found. This site is in good shape.</p>
              )}
              <div className="mt-auto flex flex-wrap gap-2">
                <Button asChild variant="brand">
                  <Link href={routes.signup}>
                    Get your {trialLeads} free leads <ArrowRight data-icon="inline-end" aria-hidden="true" />
                  </Link>
                </Button>
                <ShareButton result={state.result} />
              </div>
            </>
          ) : (
            <Button asChild variant="link" className="self-center">
              <Link href={routes.signup}>Get your {trialLeads} free leads</Link>
            </Button>
          )}
        </div>
      </Container>
    </section>
  );
}
