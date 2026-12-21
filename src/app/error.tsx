"use client";

import { useEffect } from "react";

import Link from "next/link";

import ErrorScreen, {
  primaryActionClass,
  secondaryActionClass,
} from "@/components/ErrorScreen";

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

  // Matches the entry in the server logs.
  const digest =
    typeof error === "object" && error !== null && "digest" in error
      ? error.digest
      : undefined;

  return (
    <ErrorScreen
      code="500"
      title="Something Went Wrong"
      actions={
        <>
          <button type="button" onClick={retry} className={primaryActionClass}>
            Try again
          </button>
          <Link href="/" className={secondaryActionClass}>
            Back to home
          </Link>
        </>
      }
    >
      <p>This page hit an error. Try again, or come back in a minute.</p>
      {typeof digest === "string" && (
        <p className="mt-3 text-base text-slate-300 [overflow-wrap:anywhere]">
          Error code: {digest}
        </p>
      )}
    </ErrorScreen>
  );
}
