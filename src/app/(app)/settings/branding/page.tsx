import type { Metadata } from "next";
import { BrandingForm } from "@/components/settings/branding-form";
import { canManageWorkspace } from "@/server/workspaces/settings";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Branding settings" };

export default async function BrandingSettingsPage() {
  const { workspace, role } = await requireWorkspace();
  return (
    <BrandingForm
      canEdit={canManageWorkspace(role)}
      values={{
        ctaName: workspace.ctaName,
        ctaPhotoUrl: workspace.ctaPhotoUrl,
        bookingUrl: workspace.bookingUrl,
      }}
    />
  );
}
