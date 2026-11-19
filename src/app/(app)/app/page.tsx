import Link from "next/link";

import CritiqueList from "@/components/critic/CritiqueList";
import { comingSoon, critic } from "@/content/app";
import { listRecentCritiques } from "@/lib/critic/queries";
import { requireSession } from "@/lib/session";

const cards = [
  { href: "/app/critic", title: critic.title, body: critic.body },
  {
    href: "/app/generator",
    title: comingSoon.generator.title,
    body: comingSoon.generator.body,
  },
];

export default async function DashboardPage() {
  const { user } = await requireSession();
  const firstName = user.name?.split(" ")[0];
  const recent = await listRecentCritiques(user.id, 5);

  return (
    <section>
      <h1 className="text-3xl font-medium md:text-4xl">
        Welcome{firstName ? `, ${firstName}` : ""}
      </h1>
      <p className="mt-3 max-w-2xl text-slate-300">
        Critique a design from a screenshot or a URL. The generator arrives in
        the next update.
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

      {recent.length > 0 && (
        <div className="mt-12 max-w-3xl">
          <h2 className="text-xl font-medium">Recent critiques</h2>
          <div className="mt-4">
            <CritiqueList items={recent} />
          </div>
        </div>
      )}
    </section>
  );
}
