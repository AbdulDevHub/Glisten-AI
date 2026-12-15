import { pageMetadata } from "@/lib/metadata";

import { caseStudiesSection } from "@/content/home";
import CaseStudies from "@/slices/CaseStudies";

export const metadata = pageMetadata({
  title: "Use Cases",
  description:
    "Example workflows for indie developers, agencies and design students using Glisten AI.",
  path: "/use-cases",
});

export default function UseCasesPage() {
  return (
    <>
      <h1 className="sr-only">Use cases</h1>
      <CaseStudies content={caseStudiesSection} />
    </>
  );
}
