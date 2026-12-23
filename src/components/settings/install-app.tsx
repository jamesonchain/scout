"use client";

import { Download, MonitorSmartphone } from "lucide-react";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { SettingsSection } from "@/components/settings/settings-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getInstallPrompt,
  promptInstall,
  subscribeInstallPrompt,
  wasJustInstalled,
} from "@/lib/pwa/install-prompt";
import { isIOSDevice } from "@/lib/pwa/push-support";

type Platform = "unknown" | "installed" | "ios" | "other";

/**
 * Offers to install Scout as an app. Chrome and Edge get an Install button
 * when the browser allows it; Safari gets the steps, since it has no prompt.
 */
export function InstallApp() {
  const prompt = useSyncExternalStore(subscribeInstallPrompt, getInstallPrompt, () => null);
  const justInstalled = useSyncExternalStore(subscribeInstallPrompt, wasJustInstalled, () => false);
  const [platform, setPlatform] = useState<Platform>("unknown");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    // Reading the display mode needs the browser, so it is set after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlatform(standalone ? "installed" : isIOSDevice(navigator.userAgent, navigator.maxTouchPoints) ? "ios" : "other");
  }, []);

  const installed = platform === "installed" || justInstalled;

  const install = () =>
    startTransition(async () => {
      const accepted = await promptInstall().catch(() => false);
      if (accepted) toast.success("Scout is installed. Open it from your dock, Start menu or home screen.");
    });

  return (
    <SettingsSection
      title="Install Scout"
      description="Open Scout in its own window, straight from your dock, taskbar or home screen."
      footer={
        !installed && prompt ? (
          <Button onClick={install} disabled={pending}>
            <Download aria-hidden />
            Install Scout
          </Button>
        ) : null
      }
    >
      <div className="flex items-start gap-3 text-sm" aria-live="polite">
        <MonitorSmartphone aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        {installed ? (
          <Badge variant="outline">Installed on this device</Badge>
        ) : platform === "ios" ? (
          <p className="text-muted-foreground">
            In Safari, tap Share, then <span className="font-medium text-foreground">Add to Home Screen</span>.
          </p>
        ) : prompt ? (
          <p className="text-muted-foreground">Your browser can install Scout as an app.</p>
        ) : (
          <p className="text-muted-foreground">
            In Chrome or Edge, use the install icon in the address bar, or the browser menu&rsquo;s{" "}
            <span className="font-medium text-foreground">Install Scout</span> item. In Safari on a Mac, choose File,
            then <span className="font-medium text-foreground">Add to Dock</span>.
          </p>
        )}
      </div>
    </SettingsSection>
  );
}
