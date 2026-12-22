import Link from "next/link";
import clsx from "clsx";

import { cardClass, scoreTone } from "@/components/critic/styles";

type Item = {
  id: string;
  status: "running" | "done" | "failed";
  score: number | null;
  source: "upload" | "url";
  sourceUrl: string | null;
  createdAt: Date;
  project?: { name: string } | null;
  user: { name: string; email: string } | null;
};

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

/** A list of critiques with score, source and date; links to each result. */
export default function CritiqueList({
  items,
  showProject = true,
  showAuthor = false,
  numbered = false,
  className,
}: {
  items: Item[];
  showProject?: boolean;
  /** For teams: who ran it. */
  showAuthor?: boolean;
  numbered?: boolean;
  className?: string;
}) {
  return (
    <ul className={clsx("grid grid-cols-1 gap-3", className)}>
      {items.map((item, index) => (
        <li key={item.id}>
          <Link
            href={`/app/critic/${item.id}`}
            className={clsx(
              cardClass,
              "flex items-center gap-4 p-4 outline-none ring-yellow-300 transition-colors hover:border-yellow-200/40 focus-visible:ring-2",
            )}
          >
            <Score status={item.status} score={item.score} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-white">
                {numbered && (
                  <span className={clsx(showProject && "text-slate-400")}>
                    Version {items.length - index}
                    {showProject && item.project ? " · " : null}
                  </span>
                )}
                {showProject && item.project ? item.project.name : null}
                {!showProject && !numbered ? "Critique" : null}
              </p>
              <p className="mt-1 flex gap-1 text-sm text-slate-400">
                <span className="truncate">
                  {item.source === "url" && item.sourceUrl
                    ? item.sourceUrl.replace(/^https?:\/\//, "")
                    : "Screenshot"}
                </span>
                <span className="shrink-0">
                  · {dateFormat.format(item.createdAt)}
                </span>
              </p>
              {showAuthor && (
                <p className="mt-1 truncate text-sm text-slate-400">
                  By{" "}
                  {item.user
                    ? item.user.name || item.user.email
                    : "a former member"}
                </p>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Score({
  status,
  score,
}: {
  status: Item["status"];
  score: number | null;
}) {
  if (status === "done" && score !== null) {
    return (
      <span
        role="img"
        aria-label={`Score ${score} out of 100`}
        className={clsx(
          "relative grid size-12 shrink-0 place-items-center text-lg font-medium tabular-nums",
          scoreTone(score),
        )}
      >
        <svg
          aria-hidden
          viewBox="0 0 48 48"
          className="absolute inset-0 -rotate-90 fill-none stroke-current"
        >
          <circle cx="24" cy="24" r="22" strokeWidth="3" opacity="0.18" />
          <circle
            cx="24"
            cy="24"
            r="22"
            strokeWidth="3"
            pathLength={100}
            strokeDasharray={`${score} 100`}
          />
        </svg>
        {score}
      </span>
    );
  }
  return (
    <span className="grid size-12 shrink-0 place-items-center rounded-full border border-slate-100/15 text-xs text-slate-400">
      {status === "failed" ? "Failed" : "…"}
    </span>
  );
}
