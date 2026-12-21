import Bounded from "@/components/Bounded";
import Notice from "@/components/Notice";
import SkyHeader from "@/components/SkyHeader";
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
      <SkyHeader
        hour="night"
        sky="h-[52rem]"
        star="left-[6%] top-[17%]"
        heading="What’s New in Glisten"
        intro={
          <p>
            Every release earns a mission patch. Pick one to see what it
            brought.
          </p>
        }
      >
        <PatchCollection />
      </SkyHeader>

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
