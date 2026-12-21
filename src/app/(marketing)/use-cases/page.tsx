import Bounded from "@/components/Bounded";
import Notice from "@/components/Notice";
import Trails from "@/components/use-cases/Trails";
import UseCaseHero from "@/components/use-cases/UseCaseHero";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  title: "Use Cases",
  description:
    "Example workflows for indie developers, agencies and design students using Glisten AI.",
  path: "/use-cases",
});

export default function UseCasesPage() {
  return (
    <>
      <UseCaseHero />
      <Bounded>
        <h2 className="text-balance text-center text-5xl font-medium leading-none tracking-[-0.03em] md:text-7xl">
          Side by Side
        </h2>
        <p className="mx-auto mt-6 max-w-2xl text-balance text-center text-lg text-slate-300">
          Each gold star is one credit. Your own API key uses none.
        </p>
        <Trails />
        <Notice>
          These are examples of how Glisten can be used, not customer stories.
          It is still in development.
        </Notice>
      </Bounded>
    </>
  );
}
