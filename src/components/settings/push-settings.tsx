"use client";

import { BellOff, BellRing, Send, Smartphone } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  sendTestPushAction,
  subscribePushAction,
  unsubscribePushAction,
} from "@/app/(app)/settings/notification-actions";
import { SettingsSection } from "@/components/settings/settings-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { detectPushSupport, isIOSDevice, vapidKeyToBytes, type PushSupport } from "@/lib/pwa/push-support";

type State =
  | { kind: "checking" }
  | { kind: PushSupport | "denied" }
  | { kind: "off" }
  | { kind: "on"; endpoint: string };

/** Some browsers never answer when their push service is unreachable: give up instead of spinning. */
const PUSH_TIMEOUT_MS = 20_000;
function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("timeout")), PUSH_TIMEOUT_MS)),
  ]);
}

async function serviceWorker(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (!existing) await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  return navigator.serviceWorker.ready;
}

/**
 * Turns web push on or off for this browser. The browser's permission
 * dialog only ever opens from the button, never on page load.
 */
export function PushSettings({ vapidPublicKey, devices }: { vapidPublicKey: string | null; devices: number }) {
  const [state, setState] = useState<State>({ kind: "checking" });
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const support = detectPushSupport({
        hasServiceWorker: "serviceWorker" in navigator,
        hasPushManager: "PushManager" in window,
        hasNotification: "Notification" in window,
        isIOS: isIOSDevice(navigator.userAgent, navigator.maxTouchPoints),
        isStandalone: window.matchMedia("(display-mode: standalone)").matches,
      });
      if (support !== "supported") return setState({ kind: support });
      if (Notification.permission === "denied") return setState({ kind: "denied" });
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = await registration?.pushManager.getSubscription();
      if (!cancelled) setState(subscription ? { kind: "on", endpoint: subscription.endpoint } : { kind: "off" });
    })().catch(() => !cancelled && setState({ kind: "unsupported" }));
    return () => {
      cancelled = true;
    };
  }, []);

  const turnOn = () =>
    startTransition(async () => {
      if (!vapidPublicKey) return;
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setState({ kind: permission === "denied" ? "denied" : "off" });
          return;
        }
        const registration = await withTimeout(serviceWorker());
        const subscription =
          (await registration.pushManager.getSubscription()) ??
          (await withTimeout(
            registration.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: vapidKeyToBytes(vapidPublicKey),
            }),
          ));
        const result = await subscribePushAction(subscription.toJSON());
        if (!result.ok) {
          await subscription.unsubscribe();
          toast.error(result.error ?? "Push could not be turned on.");
          return;
        }
        setState({ kind: "on", endpoint: subscription.endpoint });
        toast.success(result.message ?? "Push notifications are on.");
      } catch {
        toast.error("This browser could not turn on push. Check that it allows notifications and isn't a private window, then try again.");
      }
    });

  const turnOff = () =>
    startTransition(async () => {
      if (state.kind !== "on") return;
      const registration = await navigator.serviceWorker.getRegistration("/");
      await (await registration?.pushManager.getSubscription())?.unsubscribe().catch(() => false);
      const result = await unsubscribePushAction(state.endpoint);
      setState({ kind: "off" });
      toast.success(result.ok && result.message ? result.message : "Push notifications are off.");
    });

  const sendTest = () =>
    startTransition(async () => {
      const result = await sendTestPushAction();
      if (result.ok) toast.success(result.message ?? "Test sent.");
      else toast.error(result.error ?? "The test could not be sent.");
    });

  const status =
    state.kind === "on" ? (
      <Badge variant="outline" className="gap-1.5">
        <span aria-hidden className="size-1.5 rounded-full bg-success" />
        On in this browser
      </Badge>
    ) : null;

  return (
    <SettingsSection
      title="Push notifications"
      description="Get a notification on this computer or phone, even when Scout isn't open."
      footer={
        state.kind === "on" ? (
          <>
            <Button variant="ghost" onClick={turnOff} disabled={pending}>
              <BellOff aria-hidden />
              Turn off
            </Button>
            <Button variant="outline" onClick={sendTest} disabled={pending}>
              {pending ? <Spinner /> : <Send aria-hidden />}
              Send a test
            </Button>
          </>
        ) : state.kind === "off" && vapidPublicKey ? (
          <Button onClick={turnOn} disabled={pending}>
            {pending ? <Spinner /> : <BellRing aria-hidden />}
            Turn on push notifications
          </Button>
        ) : null
      }
    >
      <div className="flex flex-col gap-4 text-sm" aria-live="polite">
        {status}
        {!vapidPublicKey ? (
          <p className="text-muted-foreground">Push notifications aren&rsquo;t set up on this server yet.</p>
        ) : state.kind === "checking" ? (
          <p className="flex items-center gap-2 text-muted-foreground">
            <Spinner /> Checking this browser&hellip;
          </p>
        ) : state.kind === "off" ? (
          <p className="text-muted-foreground">
            Your browser will ask for permission when you turn push on.
            {devices > 0 && ` It is already on in ${devices === 1 ? "1 other browser" : `${devices} other browsers`}.`}
          </p>
        ) : state.kind === "denied" ? (
          <p className="text-muted-foreground">
            This browser blocks notifications from Scout. Allow them in the site settings (the icon next to the
            address bar), then reload this page.
          </p>
        ) : state.kind === "unsupported" ? (
          <p className="text-muted-foreground">This browser doesn&rsquo;t support push notifications.</p>
        ) : state.kind === "on" ? (
          <p className="text-muted-foreground">
            Choose which events push for in the table above. Send a test to check it arrives.
          </p>
        ) : null}

        <div className="flex gap-3 rounded-md border bg-muted/40 p-3">
          <Smartphone aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">On iPhone or iPad:</span> push only works after you add Scout
            to your Home Screen. In Safari, tap Share, then <span className="font-medium">Add to Home Screen</span>,
            open Scout from the new icon and turn push on here.
            {state.kind === "ios-needs-install" && " This browser is not the installed app yet."}
          </p>
        </div>
      </div>
    </SettingsSection>
  );
}
