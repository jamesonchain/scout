import type { NotificationType } from "@/config/notifications";

/** What the service worker receives. Keep in step with public/sw.js. */
export type PushPayload = {
  title: string;
  body: string;
  /** In-app path opened on click. */
  url: string;
  /** Same-tag notifications replace each other instead of piling up. */
  tag: string;
};

/** Push services reject payloads near 4 KB: long bodies are cut well before that. */
export const PUSH_BODY_MAX = 240;

export function buildPushPayload(input: {
  type: NotificationType;
  title: string;
  body?: string | null;
  href?: string | null;
  tag?: string;
}): PushPayload {
  const body = (input.body ?? "").trim();
  return {
    title: input.title,
    body: body.length > PUSH_BODY_MAX ? `${body.slice(0, PUSH_BODY_MAX - 1).trimEnd()}…` : body,
    url: input.href?.startsWith("/") ? input.href : "/overview",
    tag: input.tag ?? input.type,
  };
}

/** 404 and 410 mean the browser dropped the subscription: it can be deleted. */
export function isGoneSubscription(statusCode: number | undefined): boolean {
  return statusCode === 404 || statusCode === 410;
}
