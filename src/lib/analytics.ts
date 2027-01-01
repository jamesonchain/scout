"use client";

import posthog from "posthog-js";

/** Every product event Scout sends. Add new events here so names stay consistent. */
export type AnalyticsEvent =
  | "signup_completed"
  | "onboarding_completed"
  | "search_started"
  | "lead_unlocked"
  | "scan_requested"
  | "report_created"
  | "report_shared"
  | "email_draft_copied"
  | "deal_moved"
  | "proposal_sent"
  | "checkout_started"
  | "upgrade_clicked";

/** Sends a product event. No-op when PostHog is not configured. */
export function track(event: AnalyticsEvent, properties?: Record<string, unknown>) {
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  posthog.capture(event, properties);
}

/** Links later events to a signed in user. */
export function identify(userId: string, traits?: Record<string, unknown>) {
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  posthog.identify(userId, traits);
}

/** Clears the identity on sign out. */
export function resetAnalytics() {
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  posthog.reset();
}
