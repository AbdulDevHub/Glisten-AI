import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import GeneratorWorkspace from "@/components/generator/GeneratorWorkspace";
import { canUseAi } from "@/lib/ai/access";
import { getPayment } from "@/lib/billing/credits";
import { getGeneration } from "@/lib/generator/queries";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Generation" };

export default async function GenerationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await requireSession(`/app/generator/${id}`);
  const generation = await getGeneration(id, user.id);
  if (!generation) notFound();
  const payment = canUseAi(user.email) ? await getPayment(user.id) : null;

  const linkClass = "text-blue-200 underline hover:text-yellow-300";

  return (
    <section>
      <p className="break-words text-sm text-slate-400">
        <Link
          href={`/app/projects/${generation.project.id}`}
          className={linkClass}
        >
          {generation.project.name === generation.title
            ? "Project"
            : generation.project.name}
        </Link>
        {generation.critiqueId && (
          <>
            {" · "}
            <Link
              href={`/app/critic/${generation.critiqueId}`}
              className={linkClass}
            >
              Original critique
            </Link>
          </>
        )}
      </p>
      <h1 className="mt-2 break-words text-2xl font-medium md:text-3xl">
        {generation.title}
      </h1>
      <GeneratorWorkspace
        generationId={generation.id}
        title={generation.title}
        payment={payment}
        initialVersions={generation.versions.map((version) => ({
          number: version.number,
          baseNumber: version.baseNumber,
          prompt: version.prompt,
          reply: version.reply,
          code: version.code,
          status: version.status,
          error: version.error,
          hasReference: version.referencePathname !== null,
        }))}
      />
    </section>
  );
}
