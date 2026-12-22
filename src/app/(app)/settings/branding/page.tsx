import type { Metadata } from "next";
import { BrandingForm } from "@/components/settings/branding-form";
import { WhiteLabelForm } from "@/components/settings/white-label-form";
import { planFeatures } from "@/config/plans";
import { canManageWorkspace } from "@/server/workspaces/settings";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Branding settings" };

export default async function BrandingSettingsPage() {
  const { workspace, role } = await requireWorkspace();
  const canEdit = canManageWorkspace(role);
  return (
    <div className="flex flex-col gap-8">
      <BrandingForm
        canEdit={canEdit}
        values={{
          ctaName: workspace.ctaName,
          ctaPhotoUrl: workspace.ctaPhotoUrl,
          bookingUrl: workspace.bookingUrl,
        }}
      />
      <WhiteLabelForm
        canEdit={canEdit}
        planAllows={planFeatures(workspace.planId).whiteLabel}
        values={{ logoUrl: workspace.logoUrl, brandColor: workspace.brandColor, whiteLabel: workspace.whiteLabel }}
      />
    </div>
  );
}
