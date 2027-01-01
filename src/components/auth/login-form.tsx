"use client";

import { ArrowLeft, Mail } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { AppleIcon } from "@/components/auth/apple-icon";
import { GitHubIcon } from "@/components/auth/github-icon";
import { GoogleIcon } from "@/components/auth/google-icon";
import { Turnstile, type TurnstileHandle } from "@/components/auth/turnstile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { routes } from "@/config/routes";
import { signIn } from "@/lib/auth-client";
import { PROVIDER_LABELS, type SocialProvider } from "@/lib/sign-in/providers";

const emailSchema = z.email("Enter a valid email address.");

type Status = "idle" | "sending" | "sent" | SocialProvider;

const LINK = "font-medium text-foreground underline underline-offset-4 hover:text-primary";

const HUMAN_CHECK_FAILED = "We couldn't confirm you're a person. Try again, or refresh the page.";

/** True when the server turned the request away for a missing or failed Turnstile check. */
function isCaptchaError(error: { status: number; code?: string }) {
  return error.code === "MISSING_RESPONSE" || error.code === "VERIFICATION_FAILED";
}

export function LoginForm({
  next,
  initialError,
  turnstileSiteKey,
  providers = {},
  mode = "sign-in",
}: {
  next: string;
  initialError: string | null;
  /** Cloudflare Turnstile site key; sign in skips the check when it is not set. */
  turnstileSiteKey?: string | null;
  /** Optional providers that are switched on; Google is always shown. */
  providers?: { github?: boolean; apple?: boolean };
  /** Wording only: both modes sign in existing users and create new ones. */
  mode?: "sign-in" | "sign-up";
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(initialError);
  const turnstile = useRef<TurnstileHandle>(null);

  // Failed provider sign ins come back to the page they started on.
  const errorCallbackURL = `${mode === "sign-up" ? routes.signup : routes.login}?next=${encodeURIComponent(next)}`;

  /** Request options carrying a fresh Turnstile token, or null when the check could not run. */
  async function verified(): Promise<{ headers: Record<string, string> } | null> {
    if (!turnstileSiteKey) return { headers: {} };
    try {
      const token = await turnstile.current!.getToken();
      return { headers: { "x-captcha-response": token } };
    } catch {
      return null;
    }
  }

  async function sendLink(event?: FormEvent) {
    event?.preventDefault();
    const parsed = emailSchema.safeParse(email.trim());
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }
    setError(null);
    setStatus("sending");
    const fetchOptions = await verified();
    if (!fetchOptions) {
      setStatus("idle");
      setError(HUMAN_CHECK_FAILED);
      return;
    }
    const { error: sendError } = await signIn.magicLink({
      email: parsed.data,
      callbackURL: next,
      newUserCallbackURL: routes.onboarding,
      errorCallbackURL,
      fetchOptions,
    });
    if (sendError) {
      setStatus("idle");
      setError(
        sendError.status === 429
          ? "Too many attempts. Wait a minute, then try again."
          : isCaptchaError(sendError)
            ? HUMAN_CHECK_FAILED
            : sendError.code === "DISPOSABLE_EMAIL"
              ? "Throwaway inboxes can't sign up. Use your work or personal email."
              : "We couldn't send the email. Check the address and try again.",
      );
      return;
    }
    setStatus("sent");
  }

  async function continueWith(provider: SocialProvider) {
    setError(null);
    setStatus(provider);
    const fetchOptions = await verified();
    if (!fetchOptions) {
      setStatus("idle");
      setError(HUMAN_CHECK_FAILED);
      return;
    }
    const { error: socialError } = await signIn.social({
      provider,
      callbackURL: next,
      newUserCallbackURL: routes.onboarding,
      errorCallbackURL,
      fetchOptions,
    });
    if (socialError) {
      setStatus("idle");
      setError(
        isCaptchaError(socialError)
          ? HUMAN_CHECK_FAILED
          : `${PROVIDER_LABELS[provider]} sign in is unavailable right now. Use your email instead.`,
      );
    }
  }

  if (status === "sent") {
    return (
      <div className="flex flex-col gap-6" role="status" aria-live="polite">
        <div className="flex size-10 items-center justify-center rounded-lg border bg-muted/50">
          <Mail className="size-5 text-muted-foreground" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-semibold tracking-tight">Check your email</h1>
          <p className="text-sm text-muted-foreground">
            We sent a sign in link to <span className="font-medium text-foreground">{email}</span>.
            It expires in 15 minutes.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Button variant="outline" onClick={() => void sendLink()}>
            Resend link
          </Button>
          <Button variant="ghost" onClick={() => setStatus("idle")}>
            <ArrowLeft /> Use a different email
          </Button>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
        {/* Resending needs a fresh token too. */}
        {turnstileSiteKey ? <Turnstile ref={turnstile} siteKey={turnstileSiteKey} /> : null}
      </div>
    );
  }

  const busy = status !== "idle";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight">
          {mode === "sign-up" ? "Create your Scout account" : "Sign in to Scout"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {mode === "sign-up" ? (
            <>
              Start with 5 free leads, no card needed. Already have an account?{" "}
              <Link href={{ pathname: routes.login, query: { next } }} className={LINK}>
                Sign in
              </Link>
            </>
          ) : (
            <>
              New here?{" "}
              <Link href={{ pathname: routes.signup, query: { next } }} className={LINK}>
                Create an account
              </Link>{" "}
              with 5 free leads.
            </>
          )}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Button variant="outline" size="lg" className="max-md:min-h-[52px]" onClick={() => void continueWith("google")} disabled={busy}>
          {status === "google" ? <Spinner /> : <GoogleIcon className="size-4" />}
          Continue with Google
        </Button>
        {providers.github ? (
          <Button variant="outline" size="lg" className="max-md:min-h-[52px]" onClick={() => void continueWith("github")} disabled={busy}>
            {status === "github" ? <Spinner /> : <GitHubIcon className="size-4" />}
            Continue with GitHub
          </Button>
        ) : null}
        {providers.apple ? (
          <Button variant="outline" size="lg" className="max-md:min-h-[52px]" onClick={() => void continueWith("apple")} disabled={busy}>
            {status === "apple" ? <Spinner /> : <AppleIcon className="size-4" />}
            Continue with Apple
          </Button>
        ) : null}
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={sendLink} className="flex flex-col gap-3" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@studio.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "login-error" : undefined}
            disabled={busy}
            className="h-9 max-md:h-[52px]"
          />
        </div>
        {error ? (
          <p id="login-error" role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="max-md:min-h-[52px]" disabled={busy}>
          {status === "sending" ? <Spinner /> : null}
          Continue with email
        </Button>
      </form>
      {turnstileSiteKey ? <Turnstile ref={turnstile} siteKey={turnstileSiteKey} /> : null}
      <p className="text-xs text-muted-foreground">
        By continuing you agree to the{" "}
        <Link href={routes.terms} className={LINK}>
          terms
        </Link>{" "}
        and the{" "}
        <Link href={routes.acceptableUse} className={LINK}>
          acceptable use policy
        </Link>
        : no spam, no bulk messaging, and every opt out honored.
      </p>
    </div>
  );
}
