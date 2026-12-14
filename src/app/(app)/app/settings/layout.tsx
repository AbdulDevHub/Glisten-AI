import SettingsNav from "@/components/app/SettingsNav";

/** Title and tabs shared by the settings pages. Each page checks the session. */
export default function SettingsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <section>
      <h1 className="text-3xl font-medium md:text-4xl">Settings</h1>
      <SettingsNav />
      <div className="mt-6 max-w-2xl">{children}</div>
    </section>
  );
}
