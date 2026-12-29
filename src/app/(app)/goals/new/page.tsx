// Screen 7: New goal, break it down.
import { loadApp } from "@/lib/data";
import NewGoalForm from "./new-goal-form";

export default async function NewGoalPage() {
  const data = await loadApp();
  const year = Number(data.today.slice(0, 4));
  // In December, default to next year's goals.
  const planYear = data.today.slice(5, 7) === "12" ? year + 1 : year;
  const start = planYear > year ? `${planYear}-01-01` : data.today;
  return (
    <NewGoalForm
      defaultStart={start}
      defaultDeadline={`${planYear}-12-31`}
      groupId={data.group?.id ?? null}
      groupName={data.group?.shared_goals ? data.group.name : null}
    />
  );
}
