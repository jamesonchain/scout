import type { Metadata } from "next";
import { ProfileForm } from "@/components/settings/profile-form";
import { requireWorkspace } from "@/server/workspaces/current";

export const metadata: Metadata = { title: "Profile settings" };

export default async function ProfileSettingsPage() {
  const { user } = await requireWorkspace();
  return <ProfileForm name={user.name} email={user.email} />;
}
