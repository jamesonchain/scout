import { Users } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { AcceptInviteButton } from "@/components/auth/accept-invite-button";
import { SwitchAccountButton } from "@/components/auth/switch-account-button";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/routes";
import { inviteState } from "@/lib/invites";
import { getSession } from "@/server/auth/session";
import { getInviteByToken } from "@/server/workspaces/invites";

export const metadata: Metadata = { title: "Join workspace", robots: { index: false } };

function Message({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex size-10 items-center justify-center rounded-lg border bg-muted/50">
        <Users className="size-5 text-muted-foreground" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{body}</p>
      </div>
      {action}
    </div>
  );
}

async function InviteGate({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  await connection();
  const [row, session] = await Promise.all([getInviteByToken(token), getSession()]);
  const path = routes.invite(token);

  if (!row) {
    return (
      <Message
        title="Invite not found"
        body="This invite link is not valid. Ask your teammate to send a new one."
        action={
          <Button asChild variant="outline" size="lg">
            <Link href={routes.home}>Go to Scout</Link>
          </Button>
        }
      />
    );
  }

  const inviter = row.inviterName ?? "A teammate";
  const title = `Join ${row.workspaceName}`;

  if (!session) {
    return (
      <Message
        title={title}
        body={`${inviter} invited ${row.invite.email} to work together in Scout. Sign in with that email to accept.`}
        action={
          <Button asChild size="lg">
            <Link href={`${routes.login}?next=${encodeURIComponent(path)}`}>Sign in to accept</Link>
          </Button>
        }
      />
    );
  }

  const state = inviteState(row.invite, session.user.email);
  if (state === "used") {
    return (
      <Message
        title="Invite already accepted"
        body={`You're in ${row.workspaceName}.`}
        action={
          <Button asChild size="lg">
            <Link href={routes.overview}>Open Scout</Link>
          </Button>
        }
      />
    );
  }
  if (state === "expired") {
    return (
      <Message
        title="This invite has expired"
        body={`Invites last 7 days. Ask ${inviter} to send a new one.`}
      />
    );
  }
  if (state === "wrong_email") {
    return (
      <Message
        title="Wrong account"
        body={`This invite was sent to ${row.invite.email}, but you're signed in as ${session.user.email}.`}
        action={<SwitchAccountButton next={path} />}
      />
    );
  }

  return (
    <Message
      title={title}
      body={`${inviter} invited you to work on leads, reports and deals together.`}
      action={<AcceptInviteButton token={token} />}
    />
  );
}

export default function InvitePage(props: PageProps<"/invite/[token]">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6" aria-busy="true">
          <Skeleton className="size-10" />
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      }
    >
      <InviteGate {...props} />
    </Suspense>
  );
}
