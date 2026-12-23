import { CalendarClock, Coins, CreditCard, Eye, FileCheck2, MessageSquareReply, ScanSearch, type LucideIcon } from "lucide-react";
import type { NotificationType } from "@/config/notifications";
import { cn } from "@/lib/utils";

const ICONS: Record<NotificationType, LucideIcon> = {
  scan_finished: ScanSearch,
  report_opened: Eye,
  reply_logged: MessageSquareReply,
  proposal_accepted: FileCheck2,
  payment_received: CreditCard,
  credits_low: Coins,
  next_step_due: CalendarClock,
};

/** A small icon for each kind of notification; decorative, as the text says what happened. */
export function NotificationIcon({ type, className }: { type: NotificationType; className?: string }) {
  const Icon = ICONS[type] ?? ScanSearch;
  return <Icon aria-hidden className={cn("size-4", className)} />;
}
