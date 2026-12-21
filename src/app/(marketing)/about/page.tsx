import LaunchNight from "@/components/home/LaunchNight";
import Bounded from "@/components/Bounded";
import Promises from "@/components/about/Promises";
import Story from "@/components/about/Story";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "About",
  description:
    "Why Glisten AI exists, how it helps teams ship better interfaces, and what you can count on.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <Story />

      <Bounded>
        <h2 className="text-balance text-center text-5xl font-medium leading-none tracking-[-0.03em] md:text-7xl">
          What You Can Count On
        </h2>
        <Promises />
      </Bounded>

      <LaunchNight />
    </>
  );
}
