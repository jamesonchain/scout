"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { signOut } from "@/lib/auth-client";

/** Signs out, then returns to login with a path to come back to. */
export function SwitchAccountButton({ next }: { next: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      size="lg"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await signOut();
          router.replace(`${routes.login}?next=${encodeURIComponent(next)}`);
        })
      }
    >
      Sign in with a different email
    </Button>
  );
}
