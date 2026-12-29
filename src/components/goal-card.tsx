// One goal as a card: title, status, pace bar and a hint.
import Link from "next/link";
import type { GoalWithStats } from "@/lib/data";
import { paceLine, percent, progressLine } from "@/lib/format";
import { Card, PaceBar, STATUS_TEXT, StatusPill } from "./ui";

export function GoalCard({ goal }: { goal: GoalWithStats }) {
  const s = goal.stats;
  return (
    <Link href={`/goals/${goal.id}`} className="block transition hover:-translate-y-0.5">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold leading-snug">{goal.title}</h3>
          <StatusPill status={s.status} />
        </div>
        <p className="mt-1 text-muted">{progressLine(goal, s)}</p>
        <div className="mt-4">
          <PaceBar progress={s.progress} expected={s.expectedShare} status={s.status} />
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 text-sm">
          <span className="text-muted">{paceLine(goal, s)}</span>
          <span className={`text-base font-bold ${STATUS_TEXT[s.status]}`}>{percent(s.progress)}</span>
        </div>
      </Card>
    </Link>
  );
}

export function EmptyGoals({ text, cta = true }: { text: string; cta?: boolean }) {
  return (
    <Card className="text-center">
      <p className="text-muted">{text}</p>
      {cta && (
        <Link href="/goals/new" className="mt-4 inline-block rounded-2xl bg-primary px-5 py-3 font-bold text-white">
          Add a goal
        </Link>
      )}
    </Card>
  );
}
