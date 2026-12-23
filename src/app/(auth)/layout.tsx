import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { BackToHome } from "@/components/navigation/back-to-home";

/** Minimal centered layout for sign in and invite screens. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="grid h-14 grid-cols-[1fr_auto_1fr] items-center px-6">
        <BackToHome className="justify-self-start" />
        <Link
          href="/"
          aria-label="Scout home"
          className="inline-flex min-h-11 items-center rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Logo size={22} />
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 pb-24">
        <div className="w-full max-w-sm">{children}</div>
      </main>
      <footer className="px-6 py-6 text-center text-xs text-muted-foreground">
        By continuing you agree to Scout&rsquo;s terms and privacy policy.
      </footer>
    </div>
  );
}
