import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { Skeleton } from "@/components/ui/skeleton";
import { SERVICE_IDS, type ServiceId } from "@/config/onboarding";
import { routes } from "@/config/routes";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Welcome", robots: { index: false } };

async function OnboardingGate() {
  const { user, workspace } = await requireWorkspace();
  if (user.onboardingCompletedAt) redirect(routes.overview);

  const serviceType = SERVICE_IDS.includes(workspace.serviceType as ServiceId)
    ? (workspace.serviceType as ServiceId)
    : undefined;

  return (
    <OnboardingFlow
      initial={{ serviceType, niche: workspace.niche ?? "", city: workspace.city ?? "" }}
    />
  );
}

function OnboardingSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true">
      <div className="grid grid-cols-3 gap-2">
        <Skeleton className="h-1" />
        <Skeleton className="h-1" />
        <Skeleton className="h-1" />
      </div>
      <Skeleton className="h-6 w-48" />
      <div className="grid gap-2 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center px-6">
        <Logo size={22} />
      </header>
      <main className="flex flex-1 items-start justify-center px-6 pt-[8vh] pb-24">
        <div className="w-full max-w-xl">
          <Suspense fallback={<OnboardingSkeleton />}>
            <OnboardingGate />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
