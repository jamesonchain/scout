import { CommandMenuButton } from "@/components/app/command-menu";
import { CreditsMeter } from "@/components/app/credits-meter";
import { UserMenu } from "@/components/app/user-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function AppTopbar({
  user,
  credits,
}: {
  user: { name: string; email: string; image?: string | null };
  credits: { balance: number; granted: number };
}) {
  return (
    <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <SidebarTrigger aria-label="Toggle sidebar" />
      <Separator orientation="vertical" className="mr-1 data-vertical:h-4 data-vertical:self-center" />
      <CommandMenuButton />
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <CreditsMeter balance={credits.balance} granted={credits.granted} />
        <ThemeToggle />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
