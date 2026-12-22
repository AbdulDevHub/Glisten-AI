import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import SignIn from "@/components/auth/SignIn";
import { auth } from "@/lib/auth";
import { enabledSocialProviders, safeNextPath } from "@/lib/auth-providers";

export const metadata: Metadata = {
  title: "Sign In",
  robots: { index: false },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; error?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);

  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect(next);

  return (
    <SignIn
      next={next}
      providers={enabledSocialProviders()}
      linkError={params.error}
    />
  );
}
