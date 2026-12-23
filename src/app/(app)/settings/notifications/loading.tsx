import { PageSkeleton } from "@/components/states/page-skeleton";

// Its own boundary, so a client navigation into this page shows the skeleton at once.
export default function SettingsNotificationsLoading() {
  return <PageSkeleton />;
}
