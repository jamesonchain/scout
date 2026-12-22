import { createHmac, randomUUID } from "node:crypto";

/**
 * Signs a webhook body the way Polar does (Standard Webhooks): an HMAC-SHA256
 * of "id.timestamp.body" keyed with the base64 part of a whsec_ secret. Test
 * use only, for sending webhooks the app will accept.
 */
export function signWebhook(body: string, secret: string, options: { id?: string; timestamp?: number } = {}) {
  const id = options.id ?? `msg_${randomUUID()}`;
  const timestamp = String(options.timestamp ?? Math.floor(Date.now() / 1000));
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const signature = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64");
  return {
    "webhook-id": id,
    "webhook-timestamp": timestamp,
    "webhook-signature": `v1,${signature}`,
  };
}

/** A fixed whsec_ secret for tests. Never used outside tests. */
export const TEST_WEBHOOK_SECRET = `whsec_${Buffer.from("scout-test-webhook-secret-0123456789").toString("base64")}`;
