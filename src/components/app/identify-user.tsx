"use client";

import { useEffect } from "react";
import { identify } from "@/lib/analytics";

/** Links PostHog events to the signed in user (id only, no email). */
export function IdentifyUser({ userId, workspaceId }: { userId: string; workspaceId: string }) {
  useEffect(() => {
    identify(userId, { workspace_id: workspaceId });
  }, [userId, workspaceId]);
  return null;
}
