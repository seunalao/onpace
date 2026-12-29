// Screen 5: My dashboard. Today's checklist, alerts and my goals.
import Link from "next/link";
import { EmptyGoals, GoalCard } from "@/components/goal-card";
import { PersonSwitcher } from "@/components/nav";
import { RoadmapTeaser, TodayRhythm, WeeklyChecklist } from "@/components/plan";
import { Avatar, Card, PageHeader } from "@/components/ui";
import { loadApp, type AppData, type GoalWithStats } from "@/lib/data";
import { formatDate } from "@/lib/dates";
import { toggleHabit } from "../actions";
import { navPeople } from "../nav-people";

export default async function MePage() {
  const data = await loadApp();
  const { me, today } = data;

  // Today's tiny steps: my goals plus the group's shared goals.
  const habitGoals = [...me.goals, ...data.groupGoals].filter(
    (g) => g.habit_title && g.stats.habit.dueToday && today >= g.start_date && today <= g.deadline,
  );
  const missed = [...me.goals, ...data.groupGoals].filter((g) => g.stats.habit.missedTwice);

  return (
    <>
      <PageHeader
        kicker={formatDate(today, { weekday: "long", day: "numeric", month: "long" })}
        title={`Hi, ${me.name}`}
        right={<Avatar name={me.name} size="h-14 w-14 text-xl" />}
      />
      <PersonSwitcher people={navPeople(data)} hasGroup={Boolean(data.group)} />

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-6">
          <TodayRhythm person={me} today={today} />
          <TodayCard data={data} goals={habitGoals} />
          {missed.length > 0 && (
            <div className="rounded-card border border-behind/30 bg-behind/10 p-5 text-[#9A4A00]">
              <p className="font-bold">Never miss twice</p>
              <p className="mt-1">
                {missed.length === 1 ? "This one slipped" : `${missed.length} habits slipped`} two times in a row. Just do a tiny version today to get back on track.
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {missed.map((g) => (
                  <li key={g.id}>
                    <Link href={`/goals/${g.id}`} className="underline-offset-2 hover:underline">
                      {g.habit_title || g.title}
                    </Link>
                    {g.two_minute_version && <span>: {g.two_minute_version}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <WeeklyChecklist person={me} today={today} editable />
          {me.roadmap.length > 0 ? (
            <RoadmapTeaser person={me} today={today} href="/plan" />
          ) : (
            <Link href="/plan" className="block text-center font-semibold text-primary">
              Load or build your yearly roadmap
            </Link>
          )}
        </div>

        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-2xl font-bold">My goals</h2>
            <span className="text-sm text-muted">Line = where you should be by now</span>
          </div>
          {me.goals.length ? (
            me.goals.map((g) => <GoalCard key={g.id} goal={g} />)
          ) : (
            <EmptyGoals text="No goals yet. Start with one big goal for the year." />
          )}
          {!data.group && (
            <Link href="/group/setup" className="block text-center font-semibold text-primary">
              Set up a family group
            </Link>
          )}
        </section>
      </div>
    </>
  );
}

function TodayCard({ data, goals }: { data: AppData; goals: GoalWithStats[] }) {
  const doneByMe = (g: GoalWithStats) =>
    data.checkIns.some((c) => c.goal_id === g.id && c.user_id === data.user.id && c.kind === "habit" && c.date === data.today);
  const doneCount = goals.filter((g) => g.stats.habit.doneToday).length;

  return (
    <Card>
      <div className="flex items-baseline justify-between">
        <h2 className="text-xl font-bold">Today</h2>
        {goals.length > 0 && <span className="text-muted">{doneCount} of {goals.length} done</span>}
      </div>
      {goals.length === 0 && <p className="mt-3 text-muted">Nothing to tick today. Add a goal with a tiny step to fill this list.</p>}
      <ul className="mt-3 space-y-1">
        {goals.map((g) => {
          const done = g.stats.habit.doneToday;
          const mine = doneByMe(g);
          const other = done && !mine;
          const slipping = g.stats.status === "offtrack" || g.stats.status === "behind";
          const sub = other
            ? "Done by someone in your group"
            : slipping && g.two_minute_version
              ? `2-minute version: ${g.two_minute_version}`
              : g.habit_stack || (g.habit_frequency === "weekly" ? `${g.stats.habit.thisWeek} of ${g.habit_times} this week` : g.title);
          return (
            <li key={g.id}>
              <form action={toggleHabit} className="flex items-center gap-4 py-2">
                <input type="hidden" name="goal_id" value={g.id} />
                <button
                  aria-label={done ? `Untick ${g.habit_title}` : `Tick ${g.habit_title}`}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 transition ${done ? "border-onpace bg-onpace text-white" : "border-ink/15 bg-white hover:border-primary"}`}
                >
                  {done && (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M5 12l5 5L20 7" />
                    </svg>
                  )}
                </button>
                <Link href={`/goals/${g.id}`} className="min-w-0 flex-1">
                  <p className={`font-semibold ${done ? "text-ink/40 line-through" : ""}`}>{g.habit_title}</p>
                  <p className="truncate text-sm text-muted">{sub}</p>
                </Link>
                {g.stats.habit.streak > 0 && (
                  <span className="shrink-0 font-bold text-[#C2410C]" title={`${g.stats.habit.streak}-${g.stats.habit.streakUnit} streak`}>
                    🔥 {g.stats.habit.streak}
                  </span>
                )}
              </form>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
