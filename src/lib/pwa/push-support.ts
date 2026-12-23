/** What this browser can do about web push. */
export type PushSupport =
  /** Push works here. */
  | "supported"
  /** iPhone or iPad Safari: push only works once Scout is added to the Home Screen. */
  | "ios-needs-install"
  /** This browser has no web push. */
  | "unsupported";

export type BrowserFacts = {
  hasServiceWorker: boolean;
  hasPushManager: boolean;
  hasNotification: boolean;
  isIOS: boolean;
  isStandalone: boolean;
};

export function detectPushSupport(facts: BrowserFacts): PushSupport {
  if (facts.hasServiceWorker && facts.hasPushManager && facts.hasNotification) return "supported";
  if (facts.isIOS && !facts.isStandalone) return "ios-needs-install";
  return "unsupported";
}

/** iPhone, iPod and iPad, including iPads that report a Mac user agent. */
export function isIOSDevice(userAgent: string, maxTouchPoints: number): boolean {
  return /iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && maxTouchPoints > 1);
}

/** The VAPID public key as the bytes PushManager.subscribe expects. */
export function vapidKeyToBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const padded = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
