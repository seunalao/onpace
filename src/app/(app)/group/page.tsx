// Screen 4 (phone) and screen 10 (desktop): the group overview.
import Link from "next/link";
import { EmptyGoals, GoalCard } from "@/components/goal-card";
import { PersonSwitcher } from "@/components/nav";
import { Avatar, Card, PaceBar, PageHeader, Ring, STATUS_HEX, STATUS_TEXT, StatusPill } from "@/components/ui";
import { loadApp, ownerName, type AppData } from "@/lib/data";
import { COUNT_FROM, formatDate, hasBegun, yearInfo } from "@/lib/dates";
import { paceLine, percent, progressLine, streakText } from "@/lib/format";
import { countsText } from "@/lib/pace";
import { navPeople } from "../nav-people";

export default async function GroupPage() {
  const data = await loadApp();
  const { group } = data;
  const year = yearInfo(data.today);
  const begun = hasBegun(data.today);
  const startsOn = `Starts ${formatDate(COUNT_FROM, { day: "numeric", month: "long" })}`;
  const weekText = begun ? `Week ${year.week} of 52` : startsOn;

  if (!group) {
    return (
      <>
        <PageHeader kicker={weekText} title="Your group" />
        <Card className="text-center">
          <p className="text-lg font-bold">Grow together</p>
          <p className="mt-1 text-muted">
            Create a group for your family, invite them by email, and see each other&apos;s progress.
          </p>
          <Link href="/group/setup" className="mt-4 inline-block rounded-2xl bg-primary px-5 py-3 font-bold text-white">
            Set up your group
          </Link>
        </Card>
      </>
    );
  }

  const cheersThisWeek = await countCheersThisWeek(data);
  const visibleGoals = data.goals;
  const needAttention = visibleGoals.filter((g) => g.stats.status === "behind" || g.stats.status === "offtrack");

  return (
    <>
      <PageHeader
        kicker={weekText}
        title={group.name}
        sub={begun ? `${percent(year.elapsed)} of ${year.year} has passed. Here is where everyone stands.` : `Everyone starts ${year.year} at zero.`}
        right={<div className="lg:hidden"><Ring value={year.elapsed} size={84} stroke={8} /></div>}
      />
      <PersonSwitcher people={navPeople(data)} hasGroup />

      {/* Desktop: KPI cards */}
      <div className="hidden gap-4 lg:grid lg:grid-cols-4">
        <Kpi color="border-t-primary" label="Year elapsed" value={percent(year.elapsed)} sub={weekText} />
        <Kpi color="border-t-onpace" label="Group progress" value={percent(data.allSummary.progress)} sub={`Across ${visibleGoals.length} goals`} />
        <Kpi
          color="border-t-behind"
          label="Needs attention"
          value={String(needAttention.length)}
          sub={`${data.allSummary.counts.behind} behind, ${data.allSummary.counts.offtrack} off track`}
        />
        <Kpi color="border-t-[#0EA5E9]" label="Cheers this week" value={String(cheersThisWeek)} sub="Sent and received by you" />
      </div>

      {/* Phone: a ring per member */}
      <div className="grid grid-cols-2 gap-4 lg:hidden">
        {data.people.map((p) => (
          <Link key={p.id} href={p.isMe ? "/me" : `/people/${p.id}`}>
            <Card className="flex h-full flex-col items-center text-center">
              {p.visible ? (
                <>
                  <Ring value={p.summary.progress} color={STATUS_HEX[p.summary.status]} size={92} />
                  <p className="mt-3 font-bold">{p.name}</p>
                  <div className="mt-2"><StatusPill status={p.summary.status} /></div>
                  <p className="mt-2 text-sm text-muted">{memberNote(p)}</p>
                </>
              ) : (
                <>
                  <Avatar name={p.name} size="h-16 w-16 text-2xl" />
                  <p className="mt-3 font-bold">{p.name}</p>
                  <p className="mt-2 text-sm text-muted">Goals not shared</p>
                </>
              )}
            </Card>
          </Link>
        ))}
      </div>

      {/* Phone: the group's shared goals */}
      <section className="space-y-4 lg:hidden">
        <h2 className="text-2xl font-bold">{group.name} goals</h2>
        {data.groupGoals.length ? (
          data.groupGoals.map((g) => <GoalCard key={g.id} goal={g} />)
        ) : group.shared_goals ? (
          <EmptyGoals text="No shared goals yet. Add one and choose the group as its owner." />
        ) : (
          <EmptyGoals text="Shared goals are turned off for this group." cta={false} />
        )}
      </section>

      {/* Desktop: all goals table and who is on pace */}
      <div className="hidden gap-6 lg:grid lg:grid-cols-[1fr_360px]">
        <Card className="p-7">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl font-bold">All goals</h2>
            <span className="text-sm text-muted">Black line = where you should be by now</span>
          </div>
          {visibleGoals.length === 0 && <p className="mt-4 text-muted">No goals yet.</p>}
          <ul className="mt-2 divide-y divide-ink/5">
            {visibleGoals.map((g) => {
              const owner = ownerName(data, g);
              const idx = g.owner_user_id ? data.people.findIndex((p) => p.id === g.owner_user_id) : -1;
              return (
                <li key={g.id}>
                  <Link href={`/goals/${g.id}`} className="grid grid-cols-[auto_1.3fr_1fr_auto_3.5rem] items-center gap-5 py-4">
                    <span title={owner} className={`flex h-10 w-10 items-center justify-center rounded-full font-bold text-white ${idx < 0 ? "bg-[#0EA5E9]" : ["bg-[#5B5BD6]", "bg-[#E0609A]", "bg-[#22A06B]", "bg-[#F59E0B]"][idx % 4]}`}>
                      {owner[0]?.toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{g.title}</span>
                      <span className="block truncate text-sm text-muted">
                        {g.stats.status === "onpace" || g.stats.status === "done" ? progressLine(g, g.stats) : paceLine(g, g.stats).split(".")[0]}
                      </span>
                    </span>
                    <PaceBar progress={g.stats.progress} expected={g.stats.expectedShare} status={g.stats.status} />
                    <StatusPill status={g.stats.status} />
                    <span className={`text-right font-bold ${STATUS_TEXT[g.stats.status]}`}>{percent(g.stats.progress)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card className="p-7">
          <h2 className="text-xl font-bold">Who is on pace</h2>
          <ul className="mt-5 space-y-6">
            {data.people.filter((p) => p.visible).map((p) => (
              <li key={p.id} className="flex items-center gap-4">
                <Ring value={p.summary.progress} color={STATUS_HEX[p.summary.status]} size={88} />
                <div>
                  <p className="text-lg font-bold">{p.name}</p>
                  <p className="text-sm text-muted">{countsText(p.summary.counts)}</p>
                </div>
              </li>
            ))}
            {data.groupGoals.length > 0 && (
              <li className="flex items-center gap-4">
                <Ring value={data.groupSummary.progress} color={STATUS_HEX[data.groupSummary.status]} size={88} />
                <div>
                  <p className="text-lg font-bold">{group.name}</p>
                  <p className="text-sm text-muted">{countsText(data.groupSummary.counts)}</p>
                </div>
              </li>
            )}
          </ul>
        </Card>
      </div>
    </>
  );
}

function Kpi({ color, label, value, sub }: { color: string; label: string; value: string; sub: string }) {
  return (
    <div className={`rounded-card border-t-4 bg-white p-6 shadow-card ${color}`}>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-2 text-4xl font-bold">{value}</p>
      <p className="mt-1 text-sm text-muted">{sub}</p>
    </div>
  );
}

function memberNote(p: AppData["people"][number]) {
  if (!p.summary.goals) return "No goals yet";
  const need = p.summary.counts.behind + p.summary.counts.offtrack;
  if (need > 0) return `${need} of ${p.summary.goals} goals need a push`;
  if (p.summary.status === "upcoming") return `Starts ${formatDate(p.goals.map((g) => g.start_date).sort()[0], { day: "numeric", month: "long" })}`;
  const best = [...p.goals].sort((a, b) => b.stats.habit.streak - a.stats.habit.streak)[0];
  return best && best.stats.habit.streak > 1 ? `${streakText(best.stats)}: ${best.habit_title}` : "All goals on pace";
}

async function countCheersThisWeek(data: AppData) {
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const { count } = await data.supabase
    .from("cheers")
    .select("id", { count: "exact", head: true })
    .gte("created_at", since);
  return count ?? 0;
}
