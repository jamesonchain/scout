import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { IdentifyUser } from "@/components/app/identify-user";
import { UserMenu } from "@/components/app/user-menu";
import { LogoMark } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { ListSkeleton } from "@/components/states/list-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/routes";
import { requireWorkspace } from "@/server/workspaces/current";

/** Workspace name and account menu; streams in after the session is read. */
async function HeaderAccount() {
  const { user, workspace } = await requireWorkspace();
  return (
    <>
      <span className="truncate text-sm font-medium">{workspace.name}</span>
      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <UserMenu user={{ name: user.name, email: user.email, image: user.image }} />
      </div>
      <IdentifyUser userId={user.id} workspaceId={workspace.id} />
    </>
  );
}

/** Blocks the app until the user has finished onboarding. */
async function OnboardedGate({ children }: { children: React.ReactNode }) {
  const { user } = await requireWorkspace();
  if (!user.onboardingCompletedAt) redirect(routes.onboarding);
  return <>{children}</>;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-40 flex h-12 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur">
        <Link
          href={routes.overview}
          aria-label="Overview"
          className="rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <LogoMark />
        </Link>
        <span className="text-muted-foreground/50" aria-hidden="true">
          /
        </span>
        <Suspense fallback={<Skeleton className="h-4 w-32" />}>
          <HeaderAccount />
        </Suspense>
      </header>
      <main className="flex flex-1 flex-col">
        <Suspense
          fallback={
            <div className="mx-auto w-full max-w-6xl p-6">
              <ListSkeleton />
            </div>
          }
        >
          <OnboardedGate>{children}</OnboardedGate>
        </Suspense>
      </main>
    </div>
  );
}
