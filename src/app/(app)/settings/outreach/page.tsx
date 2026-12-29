import type { Metadata } from "next";
import Link from "next/link";
import { DoNotContactList } from "@/components/settings/do-not-contact-list";
import { OutreachSettingsForm } from "@/components/settings/outreach-settings-form";
import { SenderProfileForm } from "@/components/settings/sender-profile-form";
import { routes } from "@/config/routes";
import { listDoNotContact } from "@/server/outreach/do-not-contact";
import { getSavedSenderProfile, getSenderProfile } from "@/server/outreach/sender-profile";
import { getSenderPricing } from "@/server/quotes/pricing";
import { canManageWorkspace } from "@/server/workspaces/settings";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Outreach settings" };

export default async function OutreachSettingsPage() {
  const { user, workspace, role } = await requireWorkspace();
  const canEdit = canManageWorkspace(role);
  const [entries, saved, sender, pricing] = await Promise.all([
    listDoNotContact(workspace.id),
    getSavedSenderProfile(workspace.id, user.id),
    getSenderProfile(workspace.id, user.id),
    getSenderPricing(workspace, user.id),
  ]);
  return (
    <div className="flex flex-col gap-8">
      <SenderProfileForm saved={saved} defaults={sender.profile} pricing={pricing} />
      <OutreachSettingsForm
        canEdit={canEdit}
        values={{ priceRange: workspace.priceRange, senderAddress: workspace.senderAddress }}
      />
      <DoNotContactList entries={entries} canRemove={canEdit} />
      <p className="text-sm text-muted-foreground">
        Sending cold email has rules that depend on where the business is.{" "}
        <Link href={routes.helpArticle("cold-email")} className="underline underline-offset-2 hover:text-foreground">
          Read the cold email guide
        </Link>
        .
      </p>
    </div>
  );
}
