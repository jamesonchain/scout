import { Container } from "@/components/layout/container";
import { SectionTrail } from "@/components/navigation/section-trail";
import { SettingsNav } from "@/components/settings/settings-nav";
import { routes } from "@/config/routes";

export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <Container size="md" className="flex flex-col gap-8 py-8">
      <div className="flex flex-col gap-6">
        <SectionTrail section={{ href: routes.settings, label: "Settings" }} />
        <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
        <SettingsNav />
      </div>
      {children}
    </Container>
  );
}
