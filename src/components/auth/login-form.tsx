"use client";

import { ArrowLeft, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { GoogleIcon } from "@/components/auth/google-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { routes } from "@/config/routes";
import { signIn } from "@/lib/auth-client";

const emailSchema = z.email("Enter a valid email address.");

type Status = "idle" | "sending" | "sent" | "google";

export function LoginForm({ next, initialError }: { next: string; initialError: string | null }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(initialError);

  const errorCallbackURL = `${routes.login}?next=${encodeURIComponent(next)}`;

  async function sendLink(event?: FormEvent) {
    event?.preventDefault();
    const parsed = emailSchema.safeParse(email.trim());
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }
    setError(null);
    setStatus("sending");
    const { error: sendError } = await signIn.magicLink({
      email: parsed.data,
      callbackURL: next,
      newUserCallbackURL: routes.onboarding,
      errorCallbackURL,
    });
    if (sendError) {
      setStatus("idle");
      setError(
        sendError.status === 429
          ? "Too many attempts. Wait a minute, then try again."
          : "We couldn't send the email. Check the address and try again.",
      );
      return;
    }
    setStatus("sent");
  }

  async function continueWithGoogle() {
    setError(null);
    setStatus("google");
    const { error: googleError } = await signIn.social({
      provider: "google",
      callbackURL: next,
      newUserCallbackURL: routes.onboarding,
      errorCallbackURL,
    });
    if (googleError) {
      setStatus("idle");
      setError("Google sign in is unavailable right now. Use your email instead.");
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
      </div>
    );
  }

  const busy = status === "sending" || status === "google";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight">Sign in to Scout</h1>
        <p className="text-sm text-muted-foreground">
          New here? The same steps create your account, with 5 free leads.
        </p>
      </div>

      <Button variant="outline" size="lg" onClick={continueWithGoogle} disabled={busy}>
        {status === "google" ? <Spinner /> : <GoogleIcon className="size-4" />}
        Continue with Google
      </Button>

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
            className="h-9"
          />
        </div>
        {error ? (
          <p id="login-error" role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" disabled={busy}>
          {status === "sending" ? <Spinner /> : null}
          Continue with email
        </Button>
      </form>
    </div>
  );
}
