import SettingsNav from "@/components/app/SettingsNav";
import { appTitleClass } from "@/components/critic/styles";

/** Title and tabs shared by the settings pages. Each page checks the session. */
export default function SettingsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <section>
      <h1 className={appTitleClass}>Settings</h1>
      <SettingsNav />
      <div className="mt-8">{children}</div>
    </section>
  );
}
