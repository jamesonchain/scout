import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/routes";
import { env } from "@/env";
import { authErrorMessage } from "@/lib/auth-errors";
import { safeRedirect } from "@/lib/safe-redirect";
import { enabledProviders } from "@/lib/sign-in/providers";
import { getSession } from "@/server/auth/session";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Shared by /login and /signup: signed in visitors go straight on, everyone
 * else gets the form with any error from a failed sign in.
 */
export async function SignInGate({
  searchParams,
  mode,
}: {
  searchParams: SearchParams;
  mode: "sign-in" | "sign-up";
}) {
  const params = await searchParams;
  const next = safeRedirect(typeof params.next === "string" ? params.next : null, routes.overview);
  const session = await getSession();
  if (session) redirect(next);

  const error = authErrorMessage(typeof params.error === "string" ? params.error : null);
  // Read at request time, so each deployment (and the e2e server) can set its own keys.
  return (
    <LoginForm
      mode={mode}
      next={next}
      initialError={error}
      turnstileSiteKey={env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null}
      providers={enabledProviders(env)}
    />
  );
}

export function SignInSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-64" />
      </div>
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-9 w-full" />
    </div>
  );
}
