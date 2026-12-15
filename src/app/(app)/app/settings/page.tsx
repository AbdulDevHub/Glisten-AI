import type { Metadata } from "next";

import DeleteForm from "@/components/app/DeleteForm";
import SignOutButton from "@/components/app/SignOutButton";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user } = await requireSession("/app/settings");

  const rows = [
    { label: "Name", value: user.name || "Not set" },
    { label: "Email", value: user.email },
    {
      label: "Member since",
      value: new Date(user.createdAt).toLocaleDateString("en", {
        dateStyle: "medium",
      }),
    },
  ];

  return (
    <>
      <dl className="divide-y divide-slate-100/10 rounded-xl border border-blue-100/15 bg-slate-950/60">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid gap-1 px-5 py-4 sm:grid-cols-[10rem_1fr]"
          >
            <dt className="text-sm text-slate-400">{row.label}</dt>
            <dd className="break-words text-white">{row.value}</dd>
          </div>
        ))}
      </dl>
      <SignOutButton className="mt-6" />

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
