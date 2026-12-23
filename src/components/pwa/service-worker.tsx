"use client";

import { useEffect } from "react";
import { listenForInstallPrompt } from "@/lib/pwa/install-prompt";

/**
 * Registers the service worker once the page has loaded, so it never competes
 * with the first render. It adds an offline page and web push; it caches
 * nothing else. Also catches the install prompt for settings to offer.
 */
export function ServiceWorker() {
  useEffect(() => {
    listenForInstallPrompt();
    if (!("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
        // Private windows and some browsers refuse; the app works without it.
      });
    };
    if (document.readyState === "complete") register();
    else {
      window.addEventListener("load", register, { once: true });
      return () => window.removeEventListener("load", register);
    }
  }, []);
  return null;
}
