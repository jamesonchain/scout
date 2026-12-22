"use client";

import { CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { acceptProposalAction, type AcceptState } from "@/app/p/[slug]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";

type Props = { slug: string; total: string; senderName: string };

/** The prospect accepts by typing their name and email and confirming the terms. */
export function AcceptForm({ slug, total, senderName }: Props) {
  const router = useRouter();
  const [state, action, pending] = useActionState<AcceptState, FormData>(acceptProposalAction.bind(null, slug), {
    status: "idle",
  });

  useEffect(() => {
    if (state.status === "accepted") router.refresh();
  }, [state.status, router]);

  if (state.status === "accepted") {
    return (
      <div role="status" className="flex items-start gap-3 rounded-lg border border-[var(--proposal-primary)]/30 p-5">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
        <p className="text-sm">Accepted. {senderName} has been told and will be in touch to get started.</p>
      </div>
    );
  }

  const fieldError = (name: "name" | "email" | "agree") =>
    state.fieldErrors?.[name] ? (
      <p id={`accept-${name}-error`} role="alert" className="text-xs text-danger">
        {state.fieldErrors[name]}
      </p>
    ) : null;

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="accept-name">Full name</Label>
          <Input
            id="accept-name"
            name="name"
            autoComplete="name"
            required
            className="bg-background"
            aria-invalid={state.fieldErrors?.name ? true : undefined}
            aria-describedby="accept-name-error"
          />
          {fieldError("name")}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="accept-email">Email</Label>
          <Input
            id="accept-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="bg-background"
            aria-invalid={state.fieldErrors?.email ? true : undefined}
            aria-describedby="accept-email-error"
          />
          {fieldError("email")}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name="agree"
            className="mt-0.5 size-4 accent-[var(--proposal-primary)]"
            aria-invalid={state.fieldErrors?.agree ? true : undefined}
            aria-describedby="accept-agree-error"
          />
          <span>I accept the scope, price of {total} and terms above.</span>
        </label>
        {fieldError("agree")}
      </div>
      {state.error ? (
        <p role="alert" className="rounded-md bg-danger-subtle px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <Button
        type="submit"
        size="lg"
        disabled={pending}
        className="w-full bg-[var(--proposal-primary)] text-[var(--proposal-on-primary)] hover:bg-[var(--proposal-primary)]/90 sm:w-fit"
      >
        {pending ? <Spinner /> : null}
        Accept proposal
      </Button>
    </form>
  );
}
