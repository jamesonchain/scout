"use client";

import { usePathname } from "next/navigation";
import { HelpPanelButton } from "@/components/guide/help-panel";
import { routes } from "@/config/routes";

const SECTION_BY_PATH: Record<string, string> = {
  [routes.settingsBilling]: "credits",
  [routes.settingsTeam]: "team",
  [routes.settingsBranding]: "white-label",
  [routes.settingsNotifications]: "notifications",
  [routes.settingsTemplates]: "templates",
};

/** The guide section for a settings tab; general settings fall back to "settings". */
export function settingsHelpSection(pathname: string): string {
  return SECTION_BY_PATH[pathname] ?? "settings";
}

/** The "?" beside the Settings title, opening the guide for the tab you are on. */
export function SettingsHelp() {
  return <HelpPanelButton section={settingsHelpSection(usePathname())} />;
}
