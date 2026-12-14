import Link from "next/link";

import CritiqueList from "@/components/critic/CritiqueList";
import GenerationList from "@/components/generator/GenerationList";
import { critic, generator } from "@/content/app";
import { listRecentCritiques } from "@/lib/critic/queries";
import { listRecentGenerations } from "@/lib/generator/queries";
import { requireSession } from "@/lib/session";
import { listInvitesFor } from "@/lib/teams";
import { getWorkspace } from "@/lib/workspaces";

const cards = [
  { href: "/app/critic", title: critic.title, body: critic.body },
  { href: "/app/generator", title: generator.title, body: generator.body },
];

export default async function DashboardPage() {
  const { user } = await requireSession();
  const firstName = user.name?.split(" ")[0];
  const workspace = await getWorkspace();
  const [critiques, generations, invites] = await Promise.all([
    listRecentCritiques(workspace, 5),
    listRecentGenerations(workspace, 5),
    user.emailVerified ? listInvitesFor(user.email) : [],
  ]);
  const inTeam = workspace.teamId !== null;

  return (
    <section>
      <h1 className="text-3xl font-medium md:text-4xl">
        Welcome{firstName ? `, ${firstName}` : ""}
      </h1>
      <p className="mt-3 max-w-2xl text-slate-300">
        Critique a design from a screenshot or a URL, or generate a new
        component.
      </p>

      {invites.map(({ id, team }) => (
        <p
          key={id}
          className="mt-6 max-w-2xl break-words rounded-lg border border-yellow-200/30 bg-yellow-100/5 px-4 py-3 text-sm text-yellow-100"
        >
          You&apos;re invited to join {team}.{" "}
          <Link
            href={`/app/invite/${id}`}
            className="underline hover:text-yellow-300"
          >
            See the invite
          </Link>
        </p>
      ))}

      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <li key={card.href}>
            <Link
              href={card.href}
              className="block h-full rounded-xl border border-blue-100/15 bg-slate-950/60 p-5 outline-none ring-yellow-300 transition-colors hover:border-yellow-200/40 focus-visible:ring-2"
            >
              <h2 className="text-lg font-medium text-white">{card.title}</h2>
              <p className="mt-2 text-sm text-slate-400">{card.body}</p>
            </Link>
          </li>
        ))}
      </ul>

      {critiques.length > 0 && (
        <div className="mt-12 max-w-3xl">
          <h2 className="text-xl font-medium">Recent Critiques</h2>
          <div className="mt-4">
            <CritiqueList items={critiques} showAuthor={inTeam} />
          </div>
        </div>
      )}

      {generations.length > 0 && (
        <div className="mt-12 max-w-3xl">
          <h2 className="text-xl font-medium">Recent Generations</h2>
          <div className="mt-4">
            <GenerationList items={generations} showAuthor={inTeam} />
          </div>
        </div>
      )}
    </section>
  );
}
