import type { Metadata } from "next";
import Link from "next/link";
import { TemplateEditor } from "@/components/settings/template-editor";
import { routes } from "@/config/routes";
import { listWorkspaceTemplates } from "@/server/outreach/templates";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Templates" };

export default async function TemplatesSettingsPage() {
  const { workspace } = await requireWorkspace();
  const templates = await listWorkspaceTemplates(workspace.id);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-medium">Outreach templates</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Every lead page fills these with the business&apos;s real details and your{" "}
          <Link href={`${routes.settingsOutreach}#sender-profile`} className="underline underline-offset-2 hover:text-foreground">
            sender profile
          </Link>
          . Edits are saved for everyone in this workspace, and you can go back to Scout&apos;s default at any time.
        </p>
      </div>
      <TemplateEditor templates={templates} />
    </div>
  );
}
