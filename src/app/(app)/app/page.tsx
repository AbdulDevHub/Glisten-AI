import Link from "next/link";

import CritiqueList from "@/components/critic/CritiqueList";
import GenerationList from "@/components/generator/GenerationList";
import { critic, generator } from "@/content/app";
import { listRecentCritiques } from "@/lib/critic/queries";
import { listGenerations } from "@/lib/generator/queries";
import { requireSession } from "@/lib/session";

const cards = [
  { href: "/app/critic", title: critic.title, body: critic.body },
  { href: "/app/generator", title: generator.title, body: generator.body },
];

export default async function DashboardPage() {
  const { user } = await requireSession();
  const firstName = user.name?.split(" ")[0];
  const [critiques, generations] = await Promise.all([
    listRecentCritiques(user.id, 5),
    listGenerations(user.id, { limit: 5 }),
  ]);

  return (
    <section>
      <h1 className="text-3xl font-medium md:text-4xl">
        Welcome{firstName ? `, ${firstName}` : ""}
      </h1>
      <p className="mt-3 max-w-2xl text-slate-300">
        Critique a design from a screenshot or a URL, or generate a new
        component.
      </p>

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
            <CritiqueList items={critiques} />
          </div>
        </div>
      )}

      {generations.length > 0 && (
        <div className="mt-12 max-w-3xl">
          <h2 className="text-xl font-medium">Recent Generations</h2>
          <div className="mt-4">
            <GenerationList items={generations} />
          </div>
        </div>
      )}
    </section>
  );
}
