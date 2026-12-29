// Alerts: cheers and nudges you received, never-miss-twice warnings
// and milestones coming up.
import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";
import { loadApp } from "@/lib/data";
import { addDays, formatDate } from "@/lib/dates";

type Cheer = { id: string; from_user_id: string; kind: "cheer" | "nudge"; created_at: string };

export default async function AlertsPage() {
  const data = await loadApp();
  const { data: cheers } = await data.supabase
    .from("cheers")
    .select("id, from_user_id, kind, created_at")
    .eq("to_user_id", data.user.id)
    .order("created_at", { ascending: false })
    .limit(30)
    .overrideTypes<Cheer[], { merge: false }>();

  // Goals that have not started have nothing to warn about yet.
  const mine = [...data.me.goals, ...data.groupGoals].filter((g) => g.stats.status !== "upcoming");
  const missed = mine.filter((g) => g.stats.habit.missedTwice);
  const soon = addDays(data.today, 7);
  const dueSoon = mine.flatMap((g) =>
    g.stats.milestones
      .filter((m) => !m.done_at && m.due_date <= soon && !(m.target_value !== null && g.stats.actual >= Number(m.target_value)))
      .map((m) => ({ goal: g, m })),
  );
  const name = (id: string) => data.people.find((p) => p.id === id)?.name ?? "Someone";
  const nothing = !missed.length && !dueSoon.length && !cheers?.length;

  return (
    <>
      <PageHeader title="Alerts" sub="Cheers, nudges and anything that needs you." />
      {nothing && (
        <Card>
          <p className="text-muted">All quiet. Keep going!</p>
        </Card>
      )}
      <div className="space-y-4 lg:max-w-2xl">
        {missed.map((g) => (
          <Link key={g.id} href={`/goals/${g.id}`} className="block rounded-card border border-offtrack/20 bg-offtrack/5 p-5">
            <p className="font-bold text-offtrack">Never miss twice: {g.title}</p>
            <p className="mt-1 text-sm text-ink/70">
              You missed {g.habit_title || "this habit"} twice in a row.{" "}
              {g.two_minute_version ? `Try the 2-minute version: ${g.two_minute_version}.` : ""}
            </p>
          </Link>
        ))}
        {dueSoon.map(({ goal, m }) => (
          <Link key={m.id} href={`/goals/${goal.id}`} className="block rounded-card border border-behind/30 bg-behind/10 p-5">
            <p className="font-bold text-[#9A4A00]">
              {m.due_date < data.today ? "Overdue" : m.due_date === data.today ? "Due today" : `Due ${formatDate(m.due_date, { weekday: "long" })}`}: {m.title}
            </p>
            <p className="mt-1 text-sm text-ink/70">{goal.title}</p>
          </Link>
        ))}
        {(cheers ?? []).map((c) => (
          <Card key={c.id} className="flex items-center gap-4">
            <span className="text-2xl" aria-hidden>{c.kind === "cheer" ? "🎉" : "👋"}</span>
            <div>
              <p className="font-semibold">
                {name(c.from_user_id)} sent you a {c.kind}
              </p>
              <p className="text-sm text-muted">
                {new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: data.profile.timezone }).format(new Date(c.created_at))}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
