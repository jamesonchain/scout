"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { clientIp } from "@/lib/rate-limit";
import { isReportSlug } from "@/lib/reports/slug";
import { acceptProposal } from "@/server/proposals/accept";
import { rateLimitError } from "@/server/rate-limit";

export type AcceptState = {
  status: "idle" | "error" | "accepted";
  error?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "agree", string>>;
};

const signerSchema = z.object({
  name: z.string().trim().min(2, "Type your full name.").max(120, "Keep your name under 120 characters."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  agree: z.literal("on", { message: "Tick the box to accept the scope, price and terms." }),
});

const REASONS = {
  not_found: "This proposal is no longer available.",
  expired: "This proposal has expired. Ask the sender for an updated one.",
  closed: "This proposal is closed and can no longer be accepted.",
} as const;

/** The prospect accepts the proposal by typing their name and email. */
export async function acceptProposalAction(slug: string, _prev: AcceptState, form: FormData): Promise<AcceptState> {
  if (!isReportSlug(slug)) return { status: "error", error: REASONS.not_found };

  const parsed = signerSchema.safeParse({
    name: form.get("name") ?? "",
    email: form.get("email") ?? "",
    agree: form.get("agree") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: AcceptState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<AcceptState["fieldErrors"]>;
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", fieldErrors };
  }

  // A public form: cap attempts per visitor.
  const slow = await rateLimitError("proposalAccept", clientIp(await headers()));
  if (slow) return { status: "error", error: slow };

  const result = await acceptProposal(slug, { name: parsed.data.name, email: parsed.data.email });
  return result.ok ? { status: "accepted" } : { status: "error", error: REASONS[result.reason] };
}
