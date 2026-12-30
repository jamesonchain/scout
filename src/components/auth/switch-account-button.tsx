"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { signOutNow } from "@/lib/sign-out";

/** Signs out, then returns to login with a path to come back to. */
export function SwitchAccountButton({ next }: { next: string }) {
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant="outline"
      size="lg"
      disabled={pending}
      onClick={() => {
        setPending(true);
        signOutNow(next);
      }}
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
      Sign in with a different email
    </Button>
  );
}
