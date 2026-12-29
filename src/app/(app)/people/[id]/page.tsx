// Screen 6: Member view. Someone else's dashboard, view only,
// with "Send a cheer" and "Send a nudge".
import { notFound, redirect } from "next/navigation";
import { EmptyGoals, GoalCard } from "@/components/goal-card";
import { PersonSwitcher } from "@/components/nav";
import { RoadmapTeaser, WeeklyChecklist } from "@/components/plan";
import { Avatar, Card, PageHeader, Ring, STATUS_HEX } from "@/components/ui";
import { loadApp } from "@/lib/data";
import { STATUS_LABEL, countsText } from "@/lib/pace";
import { streakText } from "@/lib/format";
import { navPeople } from "../../nav-people";
import CheerButtons from "./cheer-buttons";

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await loadApp();
  if (id === data.user.id) redirect("/me");
  const index = data.people.findIndex((p) => p.id === id);
  const person = data.people[index];
  if (!person) notFound();

  const best = [...person.goals].sort((a, b) => b.stats.habit.streak - a.stats.habit.streak)[0];

  return (
    <>
      <PageHeader
        kicker="Viewing a group member"
        title={person.name}
        right={<Avatar name={person.name} index={index} size="h-14 w-14 text-xl" />}
      />
      <PersonSwitcher people={navPeople(data)} hasGroup />

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <Card>
          {person.visible ? (
            <div className="flex items-center gap-5">
              <Ring value={person.summary.progress} color={STATUS_HEX[person.summary.status]} size={104} />
              <div>
                <p className="text-xl font-bold">{person.summary.status === "upcoming" ? "Not started yet" : `${STATUS_LABEL[person.summary.status]} overall`}</p>
                <p className="mt-1 text-sm text-muted">
                  {person.summary.goals} goal{person.summary.goals === 1 ? "" : "s"}. {countsText(person.summary.counts)}.
                  {best && best.stats.habit.streak > 1 && <><br />Best streak: {best.habit_title || best.title}, {streakText(best.stats)}</>}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-muted">{person.name} has not shared their goals with the group yet. You can still cheer them on.</p>
          )}
          <CheerButtons toUserId={person.id} />
        </Card>

        {person.visible && (
          <section className="space-y-4">
            {person.planTitle && <p className="text-muted">{person.planTitle}</p>}
            <RoadmapTeaser person={person} today={data.today} href={`/plan/${person.id}`} />
            <WeeklyChecklist person={person} today={data.today} editable={false} />
            <div className="flex items-baseline justify-between">
              <h2 className="text-2xl font-bold">{person.name}&apos;s goals</h2>
              <span className="text-muted">View only</span>
            </div>
            {person.goals.length ? (
              person.goals.map((g) => <GoalCard key={g.id} goal={g} />)
            ) : (
              <EmptyGoals text={`${person.name} has no goals yet.`} cta={false} />
            )}
          </section>
        )}
      </div>
    </>
  );
}
