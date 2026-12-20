"use client";

import { useEffect } from "react";

import ButtonLink, { buttonLinkClass } from "@/components/ButtonLink";
import ErrorScreen from "@/components/ErrorScreen";

/** Shown when a page crashes. The root layout (and its styles) still render. */
export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error
      ? String((error as Error & { digest?: string }).digest ?? "")
      : "";

  return (
    <ErrorScreen
      code="500"
      title="Something Went Wrong"
      actions={
        <>
          <button type="button" onClick={retry} className={buttonLinkClass}>
            Try Again
          </button>
          <ButtonLink href="/">Back to Home</ButtonLink>
        </>
      }
    >
      <p>This page hit an error. Try again, or come back in a minute.</p>
      {digest && (
        <p className="mt-3 text-sm text-slate-500">Error code: {digest}</p>
      )}
    </ErrorScreen>
  );
}
