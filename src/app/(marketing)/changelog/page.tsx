import Bounded from "@/components/Bounded";
import Notice from "@/components/Notice";
import PatchCollection from "@/components/changelog/PatchCollection";
import ReleaseEntry from "@/components/changelog/ReleaseEntry";
import { changelog, type Release } from "@/content/changelog";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Changelog",
  description:
    "New features, improvements and fixes in Glisten AI, newest first.",
  path: "/changelog",
});

const monthName = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Newest month first, as the changelog is. */
function byMonth() {
  const months = new Map<string, Release[]>();
  for (const release of changelog) {
    const month = monthName.format(new Date(release.date));
    months.set(month, [...(months.get(month) ?? []), release]);
  }
  return [...months];
}

export default function ChangelogPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden px-4 pb-10 pt-10 md:px-6">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_50%_70%,rgba(37,99,235,0.35),transparent)] [mask-image:linear-gradient(transparent,black_18%,black_75%,transparent)]"
        />
        <div className="mx-auto max-w-6xl text-center">
          <h1 className="text-balance text-5xl font-medium md:text-7xl">
            What&rsquo;s New in Glisten
          </h1>
          <p className="mx-auto mt-6 max-w-lg text-balance text-lg text-slate-300">
            Every release earns a mission patch. Pick one to see what it
            brought.
          </p>
          <PatchCollection />
        </div>
      </section>

      <Bounded>
        {byMonth().map(([month, releases]) => (
          <section key={month} className="mt-24 w-full first:mt-0">
            <h2 className="mb-10 text-4xl font-medium md:text-5xl">{month}</h2>
            <ol>
              {releases.map((release) => (
                <ReleaseEntry key={release.slug} release={release} />
              ))}
            </ol>
          </section>
        ))}
        <Notice />
      </Bounded>
    </>
  );
}
