"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { TURNSTILE_ACTION } from "@/lib/turnstile";

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
/** Give up waiting for a verdict after this long; the visitor can try again. */
const TOKEN_TIMEOUT_MS = 30_000;

type RenderOptions = {
  sitekey: string;
  action: string;
  execution: "execute";
  appearance: "interaction-only";
  size: "flexible";
  theme: "auto";
  callback: (token: string) => void;
  "error-callback": () => boolean;
  "expired-callback": () => void;
};

type TurnstileApi = {
  render: (container: HTMLElement, options: RenderOptions) => string;
  execute: (widgetId: string) => void;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<TurnstileApi> | null = null;

/** Loads Cloudflare's script once per page, on first use. */
function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile did not load")));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Turnstile did not load"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export type TurnstileHandle = {
  /** A fresh single-use token. Shows a challenge only if Cloudflare needs one. */
  getToken: () => Promise<string>;
};

/**
 * Cloudflare Turnstile, run on demand: nothing shows until a form is
 * submitted, and then only if Cloudflare wants the visitor to click.
 */
export function Turnstile({ siteKey, ref }: { siteKey: string; ref: Ref<TurnstileHandle> }) {
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<{ api: TurnstileApi; id: string } | null>(null);
  const pending = useRef<{ resolve: (token: string) => void; reject: (error: Error) => void } | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled || !container.current) return;
        const id = api.render(container.current, {
          sitekey: siteKey,
          action: TURNSTILE_ACTION,
          execution: "execute",
          appearance: "interaction-only",
          size: "flexible",
          theme: "auto",
          callback: (token) => {
            pending.current?.resolve(token);
            pending.current = null;
          },
          "error-callback": () => {
            pending.current?.reject(new Error("Turnstile could not verify this browser"));
            pending.current = null;
            return true;
          },
          "expired-callback": () => api.reset(id),
        });
        widget.current = { api, id };
      })
      .catch(() => {
        // getToken reports the failure when the visitor submits.
      });
    return () => {
      cancelled = true;
      if (widget.current) widget.current.api.remove(widget.current.id);
      widget.current = null;
    };
  }, [siteKey]);

  useImperativeHandle(ref, () => ({
    getToken: async () => {
      const current = widget.current ?? (await loadTurnstile().then(() => widget.current));
      if (!current) throw new Error("Turnstile is not ready");
      // Tokens are single use: start each attempt from a clean widget.
      current.api.reset(current.id);
      return new Promise<string>((resolve, reject) => {
        const timer = window.setTimeout(() => {
          pending.current = null;
          reject(new Error("Turnstile timed out"));
        }, TOKEN_TIMEOUT_MS);
        pending.current = {
          resolve: (token) => {
            window.clearTimeout(timer);
            resolve(token);
          },
          reject: (error) => {
            window.clearTimeout(timer);
            reject(error);
          },
        };
        current.api.execute(current.id);
      });
    },
  }));

  return <div ref={container} className="empty:hidden" />;
}
