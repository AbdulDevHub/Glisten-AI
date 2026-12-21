import type { Metadata } from "next";
import Link from "next/link";

import ErrorScreen, {
  primaryActionClass,
  secondaryActionClass,
} from "@/components/ErrorScreen";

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
          <Link href="/" className={primaryActionClass}>
            Back to home
          </Link>
          <Link href="/docs" className={secondaryActionClass}>
            Read the docs
          </Link>
          <Link href="/contact" className={secondaryActionClass}>
            Contact us
          </Link>
        </>
      }
    >
      <p>
        There&rsquo;s nothing at this address. The page may have moved, or the
        link may have a typo.
      </p>
    </ErrorScreen>
  );
}
