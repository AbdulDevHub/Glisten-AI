import Link from "next/link";
import clsx from "clsx";

import { cardClass } from "@/components/critic/styles";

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
}: {
  items: Item[];
  showProject?: boolean;
  /** For teams: who started it. */
  showAuthor?: boolean;
}) {
  return (
    <ul className="grid grid-cols-1 gap-3">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={`/app/generator/${item.id}`}
            className={clsx(
              cardClass,
              "block p-4 outline-none ring-yellow-300 transition-colors hover:border-yellow-200/40 focus-visible:ring-2",
            )}
          >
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
          </Link>
        </li>
      ))}
    </ul>
  );
}
