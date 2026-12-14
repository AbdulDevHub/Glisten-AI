import type { Metadata } from "next";

import GenerationList from "@/components/generator/GenerationList";
import GeneratorForm from "@/components/generator/GeneratorForm";
import Notice from "@/components/Notice";
import { generator } from "@/content/app";
import { canUseAi } from "@/lib/ai/access";
import { getPayment } from "@/lib/billing/credits";
import { getCritique, listProjects } from "@/lib/critic/queries";
import { listGenerations } from "@/lib/generator/queries";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: generator.title };

export default async function GeneratorPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string; critique?: string }>;
}) {
  const { user } = await requireSession("/app/generator");
  const { project, critique: critiqueId } = await searchParams;
  const [projects, recent, critique] = await Promise.all([
    listProjects(user.id),
    listGenerations(user.id),
    critiqueId ? getCritique(critiqueId, user.id) : undefined,
  ]);
  const payment = canUseAi(user.email) && (await getPayment(user.id));

  return (
    <section>
      <h1 className="text-3xl font-medium md:text-4xl">{generator.title}</h1>
      <p className="mt-3 max-w-2xl text-slate-300">{generator.body}</p>

      <div className="mt-8 max-w-3xl">
        {payment ? (
          <GeneratorForm
            key={critique?.id ?? "prompt"}
            projects={projects.map(({ id, name }) => ({ id, name }))}
            defaultProjectId={project}
            payment={payment}
            critique={
              critique?.status === "done"
                ? {
                    id: critique.id,
                    projectName: critique.project.name,
                    issueCount: critique.issues?.length ?? 0,
                  }
                : undefined
            }
          />
        ) : (
          <Notice>{generator.closed}</Notice>
        )}
      </div>

      {recent.length > 0 && (
        <div className="mt-12 max-w-3xl">
          <h2 className="text-xl font-medium">Recent Generations</h2>
          <div className="mt-4">
            <GenerationList items={recent} />
          </div>
        </div>
      )}
    </section>
  );
}
