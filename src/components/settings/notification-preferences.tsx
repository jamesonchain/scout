"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { saveNotificationPreferenceAction } from "@/app/(app)/settings/notification-actions";
import { NotificationIcon } from "@/components/notifications/notification-icon";
import { SettingsSection } from "@/components/settings/settings-section";
import { Switch } from "@/components/ui/switch";
import {
  NOTIFICATION_CHANNEL_LABELS,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_EVENTS,
  NOTIFICATION_TYPES,
  type ChannelSettings,
  type NotificationChannel,
  type NotificationType,
} from "@/config/notifications";

type Preferences = Record<NotificationType, ChannelSettings>;
type Change = { type: NotificationType; channel: NotificationChannel; on: boolean };

/**
 * One row per event, one switch per channel. A switch flips at once and
 * saves in the background; if saving fails it flips back with an error.
 */
export function NotificationPreferences({ initial, pushReady }: { initial: Preferences; pushReady: boolean }) {
  const [, startTransition] = useTransition();
  const [preferences, apply] = useOptimistic(initial, (state, change: Change) => ({
    ...state,
    [change.type]: { ...state[change.type], [change.channel]: change.on },
  }));

  const toggle = (type: NotificationType, channel: NotificationChannel, on: boolean) => {
    startTransition(async () => {
      apply({ type, channel, on });
      const result = await saveNotificationPreferenceAction({ type, ...preferences[type], [channel]: on }).catch(
        () => null,
      );
      if (!result?.ok) toast.error(result && !result.ok && result.error ? result.error : "That setting could not be saved.");
    });
  };

  return (
    <SettingsSection
      title="What you hear about"
      description={
        pushReady
          ? "Choose how Scout tells you about each event. Push goes to every browser where you turned it on below."
          : "Choose how Scout tells you about each event. Turn on push below to get push notifications on this device."
      }
    >
      <div className="-mx-6 overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <caption className="sr-only">Notification channels for each event</caption>
          <thead>
            <tr className="border-y bg-muted/40 text-xs text-muted-foreground">
              <th scope="col" className="px-6 py-2 text-left font-medium">
                Event
              </th>
              {NOTIFICATION_CHANNELS.map((channel) => (
                <th key={channel} scope="col" className="w-20 px-2 py-2 text-center font-medium">
                  {NOTIFICATION_CHANNEL_LABELS[channel]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {NOTIFICATION_TYPES.map((type) => {
              const event = NOTIFICATION_EVENTS[type];
              return (
                <tr key={type} className="border-b last:border-b-0">
                  <th scope="row" className="px-6 py-3 text-left font-normal">
                    <span className="flex items-start gap-3">
                      <NotificationIcon type={type} className="mt-0.5 text-muted-foreground" />
                      <span className="flex flex-col gap-0.5">
                        <span className="font-medium">{event.label}</span>
                        <span className="text-xs text-muted-foreground">{event.description}</span>
                      </span>
                    </span>
                  </th>
                  {NOTIFICATION_CHANNELS.map((channel) => (
                    <td key={channel} className="px-2 py-3 text-center">
                      <Switch
                        checked={preferences[type][channel]}
                        onCheckedChange={(on) => toggle(type, channel, on)}
                        aria-label={`${event.label}: ${NOTIFICATION_CHANNEL_LABELS[channel]}`}
                        data-testid={`pref-${type}-${channel}`}
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </SettingsSection>
  );
}
