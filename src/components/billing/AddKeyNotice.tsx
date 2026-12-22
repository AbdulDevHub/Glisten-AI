import Link from "next/link";
import clsx from "clsx";

import { cardClass, primaryButtonClass } from "@/components/critic/styles";

/** The first step for free accounts: shown instead of a form. */
export default function AddKeyNotice() {
  return (
    <div className={clsx(cardClass, "p-6")}>
      <h2 className="text-2xl font-medium">Add Your API Key</h2>
      <p className="mt-2 text-slate-300">
        Glisten is free with your own Claude, OpenAI or Gemini key. Your
        provider bills you for each run, and the key is encrypted and used only
        for your runs.
      </p>
      <Link
        href="/app/settings/keys"
        className={clsx(primaryButtonClass, "mt-5")}
      >
        Add a key
      </Link>
    </div>
  );
}
