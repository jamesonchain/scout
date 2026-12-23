import "server-only";
import { Resend } from "resend";
import { UNIT_COSTS_MICRO_USD } from "@/config/costs";
import { siteConfig } from "@/config/site";
import { env } from "@/env";
import { recordCost } from "@/server/usage/record-cost";
import { type EmailContent, withSupportLine } from "./layout";

const resend = new Resend(env.RESEND_API_KEY);

export type SendEmailInput = {
  to: string;
  content: EmailContent;
  /** Short label for logs and cost records, e.g. "magic_link". */
  tag: string;
  workspaceId?: string | null;
  /** Resend de-duplicates sends that share a key for 24 hours. */
  idempotencyKey?: string;
  replyTo?: string;
};

/**
 * Sends one transactional email through Resend and records its cost.
 * Throws when Resend rejects the send so callers can surface the error.
 */
export async function sendEmail(input: SendEmailInput): Promise<{ id: string | null }> {
  // .test is reserved (RFC 2606) and can never receive mail: used by test users.
  if (/\.test$/i.test(input.to.split("@")[1] ?? "")) {
    console.info(`Skipped email "${input.tag}" to a .test address`);
    return { id: null };
  }
  const { data, error } = await resend.emails.send(
    {
      from: env.EMAIL_FROM,
      to: input.to,
      subject: input.content.subject,
      html: input.content.html,
      text: withSupportLine(input.content.text),
      // Replies reach a person: support, unless the email is about someone else (a proposal signer).
      replyTo: input.replyTo ?? siteConfig.supportEmail,
      tags: [{ name: "type", value: input.tag }],
    },
    input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : undefined,
  );

  if (error || !data) {
    throw new Error(`Email "${input.tag}" failed to send: ${error?.message ?? "unknown error"}`);
  }

  await recordCost({
    provider: "resend",
    operation: input.tag,
    unitCostMicroUsd: UNIT_COSTS_MICRO_USD.resend.email,
    workspaceId: input.workspaceId,
    referenceType: "email",
    referenceId: data.id,
  });

  return { id: data.id };
}
