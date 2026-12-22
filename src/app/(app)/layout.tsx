import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShellSkeleton } from "@/components/app/app-shell-skeleton";
import { AppSidebar } from "@/components/app/app-sidebar";
import { AppTopbar } from "@/components/app/app-topbar";
import { CommandMenuProvider } from "@/components/app/command-menu";
import { IdentifyUser } from "@/components/app/identify-user";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { getPlan, type PlanId } from "@/config/plans";
import { routes } from "@/config/routes";
import { getCreditSummary } from "@/server/credits/ledger";
import { listRecentSearches } from "@/server/searches/queries";
import { getUserWorkspaces, requireWorkspace } from "@/server/workspaces/current";

function planName(planId: string | null): string {
  if (!planId) return "Free trial";
  try {
    return getPlan(planId as PlanId).name;
  } catch {
    return "Paid plan";
  }
}

/**
 * Authenticated app shell: sidebar, top bar and command menu. Reads the
 * session, so it streams in behind a skeleton (Cache Components).
 */
async function Shell({ children }: { children: React.ReactNode }) {
  const { user, workspace } = await requireWorkspace();
  if (!user.onboardingCompletedAt) redirect(routes.onboarding);

  const [memberships, credits, recentSearches, cookieStore] = await Promise.all([
    getUserWorkspaces(user.id),
    getCreditSummary(workspace.id),
    listRecentSearches(workspace.id, 5),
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
          workspaces={memberships.map((m) => ({
            id: m.workspace.id,
            name: m.workspace.name,
            planName: planName(m.workspace.planId),
          }))}
        />
        <SidebarInset>
          <AppTopbar
            user={{ name: user.name, email: user.email, image: user.image }}
            credits={{ balance: credits.balance, granted: credits.granted }}
          />
          <div className="flex flex-1 flex-col">{children}</div>
        </SidebarInset>
      </SidebarProvider>
      <IdentifyUser userId={user.id} workspaceId={workspace.id} />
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
