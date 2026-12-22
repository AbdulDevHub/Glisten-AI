import type { Metadata } from "next";

import DeleteForm from "@/components/app/DeleteForm";
import SignOutButton from "@/components/app/SignOutButton";
import SkyPanel from "@/components/app/SkyPanel";
import { starPath } from "@/components/pricing/geometry";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user } = await requireSession("/app/settings");

  const name = user.name || user.email;
  const since = new Date(user.createdAt).toLocaleDateString("en", {
    dateStyle: "medium",
  });

  return (
    <>
      <SkyPanel className="p-6 md:p-9">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
          <svg
            aria-hidden
            viewBox="-50 -50 100 100"
            className="size-32 shrink-0 drop-shadow-[0_0_24px_rgba(255,208,87,0.45)] md:size-40"
          >
            <path d={starPath(50)} className="fill-[#ffd057]" />
            <text
              y="1"
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-[#0b0d24] text-[22px] font-medium"
            >
              {Array.from(name)[0].toUpperCase()}
            </text>
          </svg>
          <div className="min-w-0">
            <h2 className="break-words text-3xl font-medium tracking-[-0.03em]">
              {name}
            </h2>
            {user.name && (
              <p className="mt-2 break-words text-lg text-blue-50">
                {user.email}
              </p>
            )}
            <p className="mt-2 text-blue-100/80">Member since {since}</p>
            <SignOutButton className="mt-5 min-h-11 px-5" />
          </div>
        </div>
      </SkyPanel>

      <DeleteForm expected={user.email}>
        <p>
          Deletes your account, saved API keys and personal projects for good,
          and ends a Pro plan now without a refund. Work you did in a team stays
          there, without your name.
        </p>
        <p>If you own a team, hand it over or delete it first, under Team.</p>
      </DeleteForm>
    </>
  );
}
