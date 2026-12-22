import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
      <LogoMark className="size-8" />
      <div className="flex flex-col gap-2">
        <p className="num text-sm text-muted-foreground">404</p>
        <h1 className="text-2xl font-semibold tracking-tight">Nothing to scout here</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          The page you&rsquo;re looking for doesn&rsquo;t exist or has moved.
        </p>
      </div>
      <Button asChild variant="outline">
        <Link href="/">Back to Scout</Link>
      </Button>
    </main>
  );
}
