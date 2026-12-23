import type { Metadata } from "next";
import { ProfileForm } from "@/components/settings/profile-form";
import { SignInMethods } from "@/components/settings/sign-in-methods";
import { env } from "@/env";
import { authErrorMessage } from "@/lib/auth-errors";
import { SOCIAL_PROVIDERS, enabledProviders, isSocialProvider } from "@/lib/sign-in/providers";
import { getConnectedProviders } from "@/server/auth/sign-in-methods";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Profile settings" };

export default async function ProfileSettingsPage({ searchParams }: PageProps<"/settings/profile">) {
  const [{ user }, params] = await Promise.all([requireWorkspace(), searchParams]);
  const connected = await getConnectedProviders(user.id);
  const enabled = enabledProviders(env);
  // Set when a provider round trip comes back here.
  const error = typeof params.error === "string" ? authErrorMessage(params.error) : null;
  const justConnected =
    typeof params.connected === "string" && isSocialProvider(params.connected) ? params.connected : null;

  return (
    <div className="flex flex-col gap-6">
      <ProfileForm name={user.name} email={user.email} />
      <SignInMethods
        email={user.email}
        connected={connected.map((c) => ({ provider: c.provider, connectedAt: c.connectedAt.toISOString() }))}
        available={SOCIAL_PROVIDERS.filter((p) => enabled[p])}
        initialError={error}
        justConnected={justConnected}
      />
    </div>
  );
}
