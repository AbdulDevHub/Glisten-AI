import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import SignIn from "@/components/auth/SignIn";
import { auth } from "@/lib/auth";
import { enabledSocialProviders, safeNextPath } from "@/lib/auth-providers";
import { canEmailAnyone, isEmailConfigured } from "@/lib/email";

export const metadata: Metadata = {
  title: "Sign In",
  robots: { index: false },
};

/** Email links are offered only when they'd arrive, or print in development. */
function offersEmail() {
  return (
    canEmailAnyone() ||
    (process.env.NODE_ENV === "development" && !isEmailConfigured())
  );
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string | string[];
    error?: string | string[];
    /** Set on the way back from signing in, to show that it worked. */
    done?: string;
  }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);

  const session = await auth.api.getSession({ headers: await headers() });
  if (session && !params.done) redirect(next);

  const providers = enabledSocialProviders();
  const error = Array.isArray(params.error) ? params.error[0] : params.error;

  return (
    <SignIn
      next={next}
      providers={providers}
      byEmail={offersEmail() || providers.length === 0}
      welcome={session?.user.name.trim().split(/\s+/)[0]}
      // Back from signing in, but nobody is signed in: it didn't work.
      failure={session ? undefined : (error ?? (params.done && "no_session"))}
    />
  );
}
