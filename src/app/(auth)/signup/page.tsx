import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInGate, SignInSkeleton } from "../sign-in-gate";

export const metadata: Metadata = {
  title: "Create your account",
  robots: { index: false },
};

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <Suspense fallback={<SignInSkeleton />}>
      <SignInGate searchParams={searchParams} mode="sign-up" />
    </Suspense>
  );
}
