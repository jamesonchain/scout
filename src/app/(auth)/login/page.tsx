import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInGate, SignInSkeleton } from "../sign-in-gate";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense fallback={<SignInSkeleton />}>
      <SignInGate searchParams={searchParams} mode="sign-in" />
    </Suspense>
  );
}
