"use client";

import { Mail } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useOptimistic, useState, useTransition, type ComponentType } from "react";
import { toast } from "sonner";
import { disconnectProviderAction } from "@/app/(app)/settings/sign-in-method-actions";
import { AppleIcon } from "@/components/auth/apple-icon";
import { GitHubIcon } from "@/components/auth/github-icon";
import { GoogleIcon } from "@/components/auth/google-icon";
import { SettingsSection } from "@/components/settings/settings-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { routes } from "@/config/routes";
import { authClient } from "@/lib/auth-client";
import { formatRelativeTime } from "@/lib/format";
import { canRemoveMethod, signInMethods } from "@/lib/sign-in/methods";
import { PROVIDER_LABELS, SOCIAL_PROVIDERS, type SocialProvider } from "@/lib/sign-in/providers";

const ICONS: Record<SocialProvider, ComponentType<{ className?: string }>> = {
  google: GoogleIcon,
  github: GitHubIcon,
  apple: AppleIcon,
};

export type ConnectedMethod = { provider: SocialProvider; connectedAt: string };

/**
 * Settings card listing the ways into the account. The email link is always
 * on; providers can be connected (a round trip to the provider) and
 * disconnected, but never the last way in.
 */
export function SignInMethods({
  email,
  connected,
  available,
  initialError,
  justConnected,
}: {
  email: string;
  connected: ConnectedMethod[];
  /** Providers switched on for this deployment. */
  available: SocialProvider[];
  initialError: string | null;
  /** Provider the user just came back from connecting, for a confirmation. */
  justConnected: SocialProvider | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [connecting, setConnecting] = useState<SocialProvider | null>(null);
  const [error, setError] = useState<string | null>(initialError);
  const [visible, removeOptimistic] = useOptimistic(connected, (state, provider: SocialProvider) =>
    state.filter((c) => c.provider !== provider),
  );

  // Confirm once, then drop the query so a refresh does not repeat it.
  useEffect(() => {
    if (!justConnected && !initialError) return;
    if (justConnected) toast.success(`${PROVIDER_LABELS[justConnected]} connected.`);
    router.replace(pathname, { scroll: false });
  }, [justConnected, initialError, router, pathname]);

  const methods = signInMethods(
    visible.map((c) => c.provider),
    { emailLink: true },
  );
  // Providers switched on, plus any still connected after being switched off.
  const shown = SOCIAL_PROVIDERS.filter(
    (p) => available.includes(p) || visible.some((c) => c.provider === p),
  );

  async function connect(provider: SocialProvider) {
    setError(null);
    setConnecting(provider);
    const { error: linkError } = await authClient.linkSocial({
      provider,
      callbackURL: `${routes.settingsProfile}?connected=${provider}`,
      errorCallbackURL: routes.settingsProfile,
    });
    if (linkError) {
      setConnecting(null);
      setError(`We couldn't start connecting ${PROVIDER_LABELS[provider]}. Please try again.`);
    }
  }

  function disconnect(provider: SocialProvider) {
    setError(null);
    startTransition(async () => {
      removeOptimistic(provider);
      const result = await disconnectProviderAction(provider);
      if (result.ok) toast.success(result.message);
      else toast.error(result.error ?? "Something went wrong.");
    });
  }

  return (
    <SettingsSection title="Sign in methods" description="The ways you can get into Scout. Keep at least one.">
      <ul className="divide-y rounded-lg border">
        <li className="flex items-center gap-3 px-4 py-3">
          <span className="flex size-8 items-center justify-center rounded-md border bg-muted/40">
            <Mail className="size-4 text-muted-foreground" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium">Email link</span>
            <span className="truncate text-xs text-muted-foreground">Sent to {email}</span>
          </div>
          <Badge variant="outline">Always on</Badge>
        </li>
        {shown.map((provider) => {
          const Icon = ICONS[provider];
          const label = PROVIDER_LABELS[provider];
          const link = visible.find((c) => c.provider === provider);
          return (
            <li key={provider} className="flex items-center gap-3 px-4 py-3">
              <span className="flex size-8 items-center justify-center rounded-md border bg-muted/40">
                <Icon className="size-4" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium">{label}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {link ? `Connected ${formatRelativeTime(link.connectedAt)}` : "Not connected"}
                </span>
              </div>
              {link ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => disconnect(provider)}
                  disabled={pending || !canRemoveMethod(methods, provider)}
                  aria-label={`Disconnect ${label}`}
                >
                  Disconnect
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void connect(provider)}
                  disabled={connecting !== null}
                  aria-label={`Connect ${label}`}
                >
                  {connecting === provider ? <Spinner /> : null}
                  Connect
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </SettingsSection>
  );
}
