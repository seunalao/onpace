"use client";
// Navigation: the bottom bar on phones, the dark sidebar on big screens,
// and the Group | You | Them switcher at the top of the dashboards.
// "prefetch" on a link loads that whole screen quietly in the background,
// so it is already on the phone when you tap.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/auth/actions";
import { Logo } from "./ui";

export type NavPerson = { id: string; name: string; isMe: boolean; sub: string };

const icons = {
  group: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  me: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0",
  bell: "M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9m4.3 13a1.94 1.94 0 0 0 3.4 0",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.3 7.3 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.3 7.3 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.3 7.3 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.3 7.3 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z",
};

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function BottomNav({ meId }: { meId: string }) {
  const path = usePathname();
  const item = (href: string, label: string, d: string, active: boolean) => (
    <Link href={href} prefetch className={`flex flex-1 touch-manipulation flex-col items-center gap-1 text-xs font-semibold transition active:scale-95 ${active ? "text-primary" : "text-ink/45"}`}>
      <Icon d={d} />
      {label}
    </Link>
  );
  const onGroup = path.startsWith("/group") || (path.startsWith("/people/") && !path.endsWith(meId));
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-ink/5 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-md items-center px-2 py-2">
        {item("/group", "Group", icons.group, onGroup)}
        {item("/me", "Me", icons.me, path === "/me")}
        <div className="flex flex-1 justify-center">
          <Link href="/goals/new" prefetch aria-label="New goal" className="-mt-6 flex touch-manipulation transition active:scale-95 h-14 w-14 items-center justify-center rounded-2xl bg-primary text-3xl font-light text-white shadow-lg shadow-primary/30">
            +
          </Link>
        </div>
        {item("/alerts", "Alerts", icons.bell, path === "/alerts")}
        {item("/settings", "Settings", icons.gear, path.startsWith("/settings"))}
      </div>
    </nav>
  );
}

export function Sidebar({
  groupName,
  groupSub,
  people,
}: {
  groupName: string | null;
  groupSub: string;
  people: NavPerson[];
}) {
  const path = usePathname();
  const row = (href: string, name: string, sub: string, letter: string, color: string, active: boolean) => (
    <Link
      key={href}
      href={href}
      className={`flex items-center gap-3 rounded-2xl px-4 py-3 transition ${active ? "bg-white" : "hover:bg-white/5"}`}
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold text-white ${color}`}>
        {letter}
      </span>
      <span className="min-w-0">
        <span className={`block truncate font-semibold ${active ? "text-primary" : "text-white"}`}>{name}</span>
        <span className={`block truncate text-sm ${active ? "text-muted" : "text-white/60"}`}>{sub}</span>
      </span>
    </Link>
  );
  const colors = ["bg-[#5B5BD6]", "bg-[#E0609A]", "bg-[#22A06B]", "bg-[#F59E0B]", "bg-[#8B5CF6]", "bg-[#14B8A6]", "bg-[#E5484D]", "bg-[#0EA5E9]"];
  const link = (href: string, label: string) => (
    <Link key={href} href={href} className={`block rounded-xl px-4 py-2 ${path.startsWith(href) ? "text-white" : "text-white/60 hover:text-white"}`}>
      {label}
    </Link>
  );

  return (
    <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col bg-ink p-5 lg:flex">
      <Logo onDark />
      {groupName && (
        <p className="mt-8 px-4 text-xs font-semibold uppercase tracking-wider text-white/50">{groupName}</p>
      )}
      <div className="mt-3 space-y-1">
        {groupName && row("/group", "Group", groupSub, groupName[0]?.toUpperCase() ?? "G", "bg-[#0EA5E9]", path === "/group")}
        {people.map((p, i) =>
          row(
            p.isMe ? "/me" : `/people/${p.id}`,
            p.isMe ? `${p.name} (you)` : p.name,
            p.sub,
            p.name[0]?.toUpperCase() ?? "?",
            colors[i % colors.length],
            p.isMe ? path === "/me" : path === `/people/${p.id}`,
          ),
        )}
      </div>
      <div className="mt-8 space-y-1">
        {link("/goals/new", "+ New goal")}
        {link("/plan", "Roadmap")}
        {link("/alerts", "Alerts")}
        {link("/settings", "Reminders")}
        {link("/group/setup", groupName ? "Group settings" : "Create a group")}
      </div>
      <form action={signOut} className="mt-auto">
        <button className="px-4 py-2 text-white/50 hover:text-white">Sign out</button>
      </form>
    </aside>
  );
}

/** Group | Oluwaseun | God'sFavor, shown at the top on phones. */
export function PersonSwitcher({ people, hasGroup }: { people: NavPerson[]; hasGroup: boolean }) {
  const path = usePathname();
  if (!hasGroup || people.length < 2) return null;
  const tabs = [
    { href: "/group", label: "Group" },
    ...people.map((p) => ({ href: p.isMe ? "/me" : `/people/${p.id}`, label: p.name })),
  ];
  return (
    <div className="flex rounded-2xl bg-ink/5 p-1.5 lg:hidden">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          prefetch
          className={`flex-1 truncate rounded-xl px-2 py-2.5 text-center font-semibold transition ${path === t.href ? "bg-white shadow-card" : "text-ink/60"}`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
