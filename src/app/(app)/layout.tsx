// The frame around every signed-in screen:
// the sidebar on big screens and the bottom bar on phones.
import { BottomNav, Sidebar } from "@/components/nav";
import { loadApp } from "@/lib/data";
import { percent } from "@/lib/format";
import { navPeople } from "./nav-people";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const data = await loadApp();
  return (
    <div className="flex min-h-screen w-full">
      <Sidebar
        groupName={data.group?.name ?? null}
        groupSub={`${data.groupGoals.length} shared goal${data.groupGoals.length === 1 ? "" : "s"}, ${percent(data.groupSummary.progress)}`}
        people={navPeople(data)}
      />
      <main className="w-full min-w-0 flex-1 px-5 pb-32 pt-8 lg:px-12 lg:pb-12 lg:pt-10">
        <div className="mx-auto w-full max-w-md space-y-6 lg:max-w-6xl">{children}</div>
      </main>
      <BottomNav meId={data.user.id} />
    </div>
  );
}
