import type { Metadata } from "next";

import ButtonLink from "@/components/ButtonLink";
import ErrorScreen from "@/components/ErrorScreen";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <ErrorScreen
      code="404"
      title="Page Not Found"
      actions={
        <>
          <ButtonLink href="/">Back to Home</ButtonLink>
          <ButtonLink href="/docs">Read the Docs</ButtonLink>
        </>
      }
    >
      <p>This page doesn&apos;t exist, or it has moved.</p>
    </ErrorScreen>
  );
}
