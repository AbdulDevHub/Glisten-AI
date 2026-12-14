import type { Metadata } from "next";

import Notice from "@/components/Notice";
import CritiqueForm from "@/components/critic/CritiqueForm";
import CritiqueList from "@/components/critic/CritiqueList";
import { critic } from "@/content/app";
import { canUseAi } from "@/lib/ai/access";
import { getPayment } from "@/lib/billing/credits";
import { listProjects, listRecentCritiques } from "@/lib/critic/queries";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: critic.title };

export default async function CriticPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const { user } = await requireSession("/app/critic");
  const [{ project }, projectRows, recent] = await Promise.all([
    searchParams,
    listProjects(user.id),
    listRecentCritiques(user.id),
  ]);
  const payment = canUseAi(user.email) && (await getPayment(user.id));

  return (
    <section>
      <h1 className="text-3xl font-medium md:text-4xl">{critic.title}</h1>
      <p className="mt-3 max-w-2xl text-slate-300">{critic.body}</p>

      <div className="mt-8 max-w-3xl">
        {payment ? (
          <CritiqueForm
            projects={projectRows.map(({ id, name }) => ({ id, name }))}
            defaultProjectId={project}
            payment={payment}
          />
        ) : (
          <Notice>{critic.closed}</Notice>
        )}
      </div>

      {recent.length > 0 && (
        <div className="mt-12 max-w-3xl">
          <h2 className="text-xl font-medium">Recent Critiques</h2>
          <div className="mt-4">
            <CritiqueList items={recent} />
          </div>
        </div>
      )}
    </section>
  );
}
