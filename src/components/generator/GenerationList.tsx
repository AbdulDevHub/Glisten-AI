import Link from "next/link";
import clsx from "clsx";

import { cardClass } from "@/components/critic/styles";
import { starPath } from "@/components/pricing/geometry";

type Item = {
  id: string;
  title: string;
  updatedAt: Date;
  versions: number;
  project?: { name: string } | null;
  user: { name: string; email: string } | null;
};

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

/** A list of generations with their project, versions and last change. */
export default function GenerationList({
  items,
  showProject = true,
  showAuthor = false,
  className,
}: {
  items: Item[];
  showProject?: boolean;
  /** For teams: who started it. */
  showAuthor?: boolean;
  className?: string;
}) {
  return (
    <ul className={clsx("grid grid-cols-1 gap-3", className)}>
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={`/app/generator/${item.id}`}
            className={clsx(
              cardClass,
              "group flex items-center gap-4 p-4 outline-none ring-yellow-300 transition-colors hover:border-yellow-200/40 focus-visible:ring-2",
            )}
          >
            <VersionStars count={item.versions} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-white">{item.title}</p>
              <p className="mt-1 flex gap-1 text-sm text-slate-400">
                {showProject &&
                  item.project &&
                  item.project.name !== item.title && (
                    <>
                      <span className="truncate">{item.project.name}</span>
                      <span aria-hidden>·</span>
                    </>
                  )}
                <span className="shrink-0">
                  {item.versions === 1
                    ? "1 version"
                    : `${item.versions} versions`}{" "}
                  · {dateFormat.format(item.updatedAt)}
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

const PLACES = [
  [11, 32],
  [19, 17],
  [28, 28],
  [37, 12],
];

/** One joined star per version, up to four. The newest is gold. */
function VersionStars({ count }: { count: number }) {
  const shown = Math.min(Math.max(count, 1), PLACES.length);
  const places = shown === 1 ? [[24, 24]] : PLACES.slice(0, shown);
  return (
    <svg
      aria-hidden
      viewBox="0 0 48 48"
      className="size-12 shrink-0 rounded-full bg-[#1b2270]/70"
    >
      <path
        d={`M${places.map((place) => place.join(" ")).join("L")}`}
        className="fill-none stroke-blue-100/50"
      />
      {places.map(([x, y], i) => (
        <path
          key={i}
          d={starPath(i === shown - 1 ? 9 : 5)}
          transform={`translate(${x} ${y})`}
          className={i === shown - 1 ? "fill-[#ffd057]" : "fill-blue-100"}
        />
      ))}
    </svg>
  );
}
