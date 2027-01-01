"use client";

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { completeOnboarding, type OnboardingState } from "@/app/onboarding/actions";
import { LocationCombobox } from "@/components/places/location-combobox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { SERVICES, SUGGESTED_NICHES, type ServiceId } from "@/config/onboarding";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { onboardingSchema } from "@/lib/validation/onboarding";

const STEPS = ["Service", "Niche", "City"] as const;

type Answers = { serviceType: ServiceId | ""; niche: string; city: string; placeId: number | null };

/** Answers so far, kept for this tab so leaving for the home page and coming back loses nothing. */
const DRAFT_KEY = "scout:onboarding-draft";

function readDraft(): { step: number; answers: Answers } | null {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw) as { step?: unknown; answers?: Partial<Answers> };
    const step = typeof draft.step === "number" && draft.step >= 0 && draft.step < STEPS.length ? draft.step : 0;
    const a = draft.answers ?? {};
    const serviceType = SERVICES.some((s) => s.id === a.serviceType) ? (a.serviceType as ServiceId) : "";
    return {
      step,
      answers: {
        serviceType,
        niche: typeof a.niche === "string" ? a.niche.slice(0, 120) : "",
        city: typeof a.city === "string" ? a.city.slice(0, 120) : "",
        placeId: typeof a.placeId === "number" && Number.isInteger(a.placeId) ? a.placeId : null,
      },
    };
  } catch {
    return null;
  }
}

export function OnboardingFlow({ initial }: { initial: Partial<Answers> }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({
    serviceType: initial.serviceType ?? "",
    niche: initial.niche ?? "",
    city: initial.city ?? "",
    placeId: null,
  });
  const [errors, setErrors] = useState<OnboardingState["fieldErrors"]>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const field = (["serviceType", "niche", "city"] as const)[step]!;

  // Pick up where this tab left off. Read after mount, so the server markup matches.
  const restored = useRef(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const draft = readDraft();
      restored.current = true;
      if (!draft) return;
      setAnswers((current) => ({
        serviceType: draft.answers.serviceType || current.serviceType,
        niche: draft.answers.niche || current.niche,
        city: draft.answers.city || current.city,
        placeId: draft.answers.city ? draft.answers.placeId : current.placeId,
      }));
      setStep(draft.step);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    // Until the draft is read, saving would overwrite it with the empty start.
    if (!restored.current) return;
    try {
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ step, answers }));
    } catch {
      // Storage can be full or blocked; the flow still works without a draft.
    }
  }, [step, answers]);

  function validateCurrent(): boolean {
    const shape = onboardingSchema.shape[field];
    const result = shape.safeParse(answers[field]);
    if (!result.success) {
      setErrors({ [field]: result.error.issues[0]?.message });
      return false;
    }
    setErrors({});
    return true;
  }

  function next(event?: FormEvent) {
    event?.preventDefault();
    if (!validateCurrent()) return;
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    setFormError(null);
    startTransition(async () => {
      track("onboarding_completed", { serviceType: answers.serviceType });
      const result = await completeOnboarding({
        serviceType: answers.serviceType as ServiceId,
        niche: answers.niche,
        city: answers.city,
        placeId: answers.placeId,
      });
      // Only reached on failure; success redirects to the first search.
      if (result.fieldErrors) {
        setErrors(result.fieldErrors);
        const firstBad = (["serviceType", "niche", "city"] as const).findIndex(
          (k) => result.fieldErrors?.[k],
        );
        if (firstBad >= 0) setStep(firstBad);
      }
      if (result.error) setFormError(result.error);
    });
  }

  return (
    <MotionConfig reducedMotion="user">
      <form onSubmit={next} className="flex flex-col gap-8" noValidate>
        <ol className="grid grid-cols-3 gap-2" aria-label="Onboarding progress">
          {STEPS.map((label, i) => (
            <li key={label} className="flex flex-col gap-2">
              <span
                className={cn(
                  "h-1 rounded-full transition-colors",
                  i <= step ? "bg-brand" : "bg-muted",
                )}
              />
              <span
                className={cn("text-xs", i === step ? "text-foreground" : "text-muted-foreground")}
                aria-current={i === step ? "step" : undefined}
              >
                <span className="num">{i + 1}</span> · {label}
              </span>
            </li>
          ))}
        </ol>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="flex flex-col gap-6"
          >
            {step === 0 ? (
              <fieldset className="flex flex-col gap-4">
                <legend className="mb-4 flex flex-col gap-1">
                  <span className="text-xl font-semibold tracking-tight">What do you sell?</span>
                  <span className="text-sm text-muted-foreground">
                    Scout tunes audits and pitches to your service.
                  </span>
                </legend>
                <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
                  {SERVICES.map((service) => {
                    const selected = answers.serviceType === service.id;
                    return (
                      <label
                        key={service.id}
                        className={cn(
                          "relative flex cursor-pointer flex-col gap-1 rounded-lg border p-4 transition-colors hover:bg-muted/50",
                          "has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                          selected && "border-brand bg-brand-subtle hover:bg-brand-subtle",
                        )}
                      >
                        <input
                          type="radio"
                          name="serviceType"
                          value={service.id}
                          checked={selected}
                          onChange={() => {
                            setAnswers({ ...answers, serviceType: service.id });
                            setErrors({});
                          }}
                          className="sr-only"
                        />
                        <span className="flex items-center justify-between text-sm font-medium">
                          {service.label}
                          {selected ? <Check className="size-4 text-brand" aria-hidden="true" /> : null}
                        </span>
                        <span className="text-xs text-muted-foreground">{service.description}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}

            {step === 1 ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="text-xl font-semibold tracking-tight">Which businesses do you target?</h1>
                  <p className="text-sm text-muted-foreground">
                    Pick a niche. You can search any other niche later.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="niche">Niche</Label>
                  <Input
                    id="niche"
                    autoFocus
                    placeholder="e.g. Dentists"
                    value={answers.niche}
                    onChange={(e) => setAnswers({ ...answers, niche: e.target.value })}
                    aria-invalid={errors?.niche ? true : undefined}
                    className="h-11"
                  />
                </div>
                <div className="flex flex-wrap gap-2" aria-label="Suggested niches">
                  {SUGGESTED_NICHES.map((niche) => (
                    <button
                      key={niche}
                      type="button"
                      onClick={() => {
                        setAnswers({ ...answers, niche });
                        setErrors({});
                      }}
                      className={cn(
                        "min-h-11 rounded-full border px-3 py-1 text-xs transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                        answers.niche === niche && "border-brand bg-brand-subtle",
                      )}
                    >
                      {niche}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="text-xl font-semibold tracking-tight">Where do you want clients?</h1>
                  <p className="text-sm text-muted-foreground">
                    Your first search looks for {answers.niche.trim() || "businesses"} within 10 km.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="city">City</Label>
                  <LocationCombobox
                    id="city"
                    name="city"
                    autoFocus
                    placeholder="e.g. Austin, Texas"
                    defaultValue={answers.city}
                    defaultPlaceId={answers.placeId}
                    onChange={(city, place) => setAnswers((current) => ({ ...current, city, placeId: place?.id ?? null }))}
                    invalid={Boolean(errors?.city)}
                    inputClassName="h-11"
                  />
                </div>
              </div>
            ) : null}

            {errors?.[field] || formError ? (
              <p role="alert" className="text-sm text-danger">
                {errors?.[field] ?? formError}
              </p>
            ) : null}
          </motion.div>
        </AnimatePresence>

        <div className="flex items-center justify-between gap-2 border-t pt-6">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setErrors({});
              setStep(step - 1);
            }}
            disabled={step === 0 || pending}
            className="min-h-11"
          >
            <ArrowLeft /> Back
          </Button>
          <Button
            type="submit"
            variant={step === STEPS.length - 1 ? "brand" : "default"}
            disabled={pending}
            className="min-h-11"
          >
            {pending ? <Spinner /> : null}
            {step === STEPS.length - 1 ? "Find my first leads" : "Continue"}
            {pending ? null : <ArrowRight />}
          </Button>
        </div>
      </form>
    </MotionConfig>
  );
}
