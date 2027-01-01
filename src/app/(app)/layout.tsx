import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShellSkeleton } from "@/components/app/app-shell-skeleton";
import { AppSidebar } from "@/components/app/app-sidebar";
import { AppTopbar } from "@/components/app/app-topbar";
import { SeasonBanner } from "@/components/seasonal/season-banner";
import { CommandMenuProvider } from "@/components/app/command-menu";
import { IdentifyUser } from "@/components/app/identify-user";
import { AppReady } from "@/components/motion/app-ready";
import { CelebrationHost } from "@/components/motion/celebration";
import { FirstRunTour } from "@/components/guide/first-run-tour";
import { ServiceWorker } from "@/components/pwa/service-worker";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { planDisplayName } from "@/config/plans";
import { env } from "@/env";
import { isAdmin } from "@/lib/admin/allowlist";
import { routes } from "@/config/routes";
import { getRequestCreditSummary } from "@/server/credits/ledger";
import { getInbox } from "@/server/notifications/inbox";
import { hasWorkspaceSearches, listRecentSearches } from "@/server/searches/queries";
import { requireWorkspace } from "@/server/workspaces/current";
import { MobileBottomNav } from "@/components/app/mobile-bottom-nav";
import { TOUR_COOKIE } from "@/lib/tour";

/**
 * Authenticated app shell: sidebar, top bar and command menu. Reads the
 * session, so it streams in behind a skeleton (Cache Components).
 */
async function Shell({ children }: { children: React.ReactNode }) {
  const { user, workspace, memberships } = await requireWorkspace();
  if (!user.onboardingCompletedAt) redirect(routes.onboarding);

  const [credits, recentSearches, hasSearches, inbox, cookieStore] = await Promise.all([
    getRequestCreditSummary(workspace.id),
    listRecentSearches(workspace.id, 5),
    hasWorkspaceSearches(workspace.id),
    getInbox(user.id, workspace.id),
    cookies(),
  ]);
  const sidebarOpen = cookieStore.get("sidebar_state")?.value !== "false";

  return (
    <CommandMenuProvider
      data={{
        currentWorkspaceId: workspace.id,
        workspaces: memberships.map((m) => ({ id: m.workspace.id, name: m.workspace.name })),
        recentSearches: recentSearches.map((s) => ({
          id: s.id,
          label: `${s.niche} in ${s.location}`,
        })),
      }}
    >
      <SidebarProvider defaultOpen={sidebarOpen}>
        <AppSidebar
          currentWorkspaceId={workspace.id}
          isAdmin={isAdmin(user, env.ADMIN_EMAILS)}
          workspaces={memberships.map((m) => ({
            id: m.workspace.id,
            name: m.workspace.name,
            planName: planDisplayName(m.workspace.planId),
          }))}
        />
        {/* min-w-0 lets wide content such as the pipeline board scroll inside the page instead of widening it. */}
        <SidebarInset className="min-w-0">
          <SeasonBanner />
          <AppTopbar
            user={{ name: user.name, email: user.email, image: user.image }}
            credits={{ balance: credits.balance, granted: credits.granted }}
            inbox={inbox}
          />
          <div data-app-content="" className="flex min-w-0 flex-1 flex-col pb-[calc(64px+env(safe-area-inset-bottom))] md:pb-0">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
      <MobileBottomNav credits={{ balance: credits.balance, granted: credits.granted }} planName={planDisplayName(workspace.planId)} inbox={inbox} isAdmin={isAdmin(user, env.ADMIN_EMAILS)} />
      <FirstRunTour done={Boolean(user.firstRunTourCompletedAt) || cookieStore.get(TOUR_COOKIE)?.value === "done"} hasSearches={hasSearches} />
      <IdentifyUser userId={user.id} workspaceId={workspace.id} />
      <ServiceWorker />
      <CelebrationHost />
      <AppReady />
    </CommandMenuProvider>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
