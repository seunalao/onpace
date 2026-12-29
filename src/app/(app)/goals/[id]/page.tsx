// Screen 8: Goal detail. Progress, pace chart, this week's tasks,
// milestones and the 4-week habit grid.
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Card, Ring, STATUS_HEX, STATUS_TEXT, StatusPill } from "@/components/ui";
import { loadApp, ownerName, type GoalWithStats } from "@/lib/data";
import { addDays, formatDate, weekStart, yearInfo } from "@/lib/dates";
import { amount, money, paceLine, streakText } from "@/lib/format";
import {
  addMilestone,
  addTask,
  archiveGoal,
  deleteCheckIn,
  deleteTask,
  logProgress,
  toggleHabit,
  toggleMilestone,
  toggleTask,
} from "../../actions";
import { PaceChart } from "./pace-chart";
import type { CheckIn } from "@/lib/pace";

export default async function GoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await loadApp();
  const goal = data.goals.find((g) => g.id === id);
  if (!goal) notFound();

  const s = goal.stats;
  const me = data.user.id;
  const isGroupGoal = goal.owner_user_id === null;
  const canCheckIn = goal.owner_user_id === me || isGroupGoal;
  const canEdit = goal.owner_user_id === me || (isGroupGoal && (goal.created_by === me || data.myMembership?.role === "admin"));
  const color = STATUS_HEX[s.status];
  const backHref = isGroupGoal ? "/group" : goal.owner_user_id === me ? "/me" : `/people/${goal.owner_user_id}`;

  // Points for the chart: running total by date.
  const myCheckIns = data.checkIns.filter((c) => c.goal_id === goal.id);
  const values = new Map<string, number>();
  if (goal.type === "amount" || goal.type === "count") {
    for (const c of myCheckIns.filter((c) => c.kind === "progress")) values.set(c.date, (values.get(c.date) ?? 0) + Number(c.value));
  } else if (goal.type === "habit") {
    for (const d of s.habitDates) values.set(d, 1);
  } else {
    for (const m of s.milestones) if (m.done_at) { const d = m.done_at.slice(0, 10); values.set(d, (values.get(d) ?? 0) + 1); }
  }
  const points: [string, number][] = [];
  for (const d of [...values.keys()].sort()) {
    points.push([d, (points.at(-1)?.[1] ?? 0) + values.get(d)!]);
  }

  const thisWeek = weekStart(data.today);
  const weekTasks = data.tasks.filter((t) => t.goal_id === goal.id && t.week_start >= thisWeek);
  const recent = myCheckIns.filter((c) => c.kind === "progress").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  const unitLabel = goal.type === "count" ? goal.unit : goal.type === "amount" ? "" : goal.type === "habit" ? (goal.habit_frequency === "daily" ? "days" : "sessions") : "milestones";

  return (
    <div className="space-y-6 lg:max-w-3xl">
      <div className="flex items-center justify-between">
        <Link href={backHref} className="flex items-center gap-2 text-muted">
          <span aria-hidden className="text-xl">‹</span>
          {isGroupGoal ? data.group?.name ?? "Group" : goal.owner_user_id === me ? "My goals" : `${ownerName(data, goal)}'s goals`}
        </Link>
        <StatusPill status={s.status} />
      </div>

      <header>
        <h1 className="text-3xl font-bold tracking-tight">{goal.title}</h1>
        <p className="mt-1 text-muted">
          {goal.identity_statement || goal.area}
          {" · "}by {formatDate(goal.deadline, { day: "numeric", month: "short", year: "numeric" })}
        </p>
      </header>

      {/* Progress and pace chart */}
      <Card>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p>
              <span className="text-5xl font-bold">
                {goal.type === "amount" ? money(goal.unit, s.actual) : Math.round(s.actual * 10) / 10}
              </span>
              <span className="text-2xl font-semibold text-muted">
                {" "}/ {goal.type === "amount" ? money(goal.unit, s.target) : `${s.target} ${unitLabel}`}
              </span>
            </p>
            <p className={`mt-2 font-semibold ${STATUS_TEXT[s.status]}`}>{paceLine(goal, s)}</p>
          </div>
          <Ring value={s.progress} color={color} size={100} />
        </div>
        {data.today >= goal.start_date ? (
          <div className="mt-6">
            <PaceChart start={goal.start_date} deadline={goal.deadline} today={data.today} target={s.target} points={points} color={color} checkpoints={s.checkpoints.map((c) => [c.due_date, Number(c.target_value)] as [string, number])} />
          </div>
        ) : (
          <p className="mt-4 text-muted">This goal starts on {formatDate(goal.start_date, { day: "numeric", month: "long" })}.</p>
        )}
        {(goal.type === "count" || (goal.type === "amount" && goal.area === "Financial")) && s.status !== "done" && (
          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            {(goal.type === "amount"
              ? [
                  ["a day", s.plan.perDay],
                  ["a week (plan)", s.plan.perWeek],
                  ["a week to catch up", s.catchUpWeekly],
                ]
              : [
                  ["a week (plan)", s.plan.perWeek],
                  ["a month (plan)", s.plan.perMonth],
                  ["a week to catch up", s.catchUpWeekly],
                ]
            ).map(([label, v]) => (
              <div key={label as string} className="rounded-2xl bg-page px-2 py-3">
                <p className="text-xs text-muted">{label}</p>
                <p className="mt-1 font-bold">{goal.type === "amount" ? money(goal.unit, v as number) : Math.round((v as number) * 10) / 10}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Log an amount or a count */}
      {canCheckIn && (goal.type === "amount" || goal.type === "count") && (
        <Card>
          <h2 className="text-lg font-bold">Log progress</h2>
          <ActionForm
            action={logProgress}
            submit="Add"
            className="mt-3 grid grid-cols-[1fr_auto] gap-3 [&>p]:col-span-2"
            buttonClass="rounded-2xl bg-primary px-5 py-3 font-bold text-white disabled:opacity-60"
          >
            <input type="hidden" name="goal_id" value={goal.id} />
            <input
              name="value"
              inputMode="decimal"
              required
              placeholder={goal.type === "amount" ? `${goal.unit} amount` : `How many ${goal.unit}`}
              className="min-w-0 rounded-2xl border border-ink/10 px-4 py-3 outline-none focus:border-primary"
            />
          </ActionForm>
          {recent.length > 0 && (
            <ul className="mt-4 divide-y divide-ink/5 text-sm">
              {recent.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="text-muted">{formatDate(c.date)}{c.note && ` · ${c.note}`}</span>
                  <span className="flex items-center gap-3">
                    <span className="font-semibold">{amount(goal, Number(c.value))}</span>
                    {c.user_id === me && !c.task_id && (
                      <form action={deleteCheckIn}>
                        <input type="hidden" name="check_in_id" value={c.id} />
                        <button className="text-muted hover:text-offtrack" aria-label="Delete entry">✕</button>
                      </form>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {/* Monthly tracker for money goals */}
      {goal.type === "amount" && goal.area === "Financial" && <MonthlyTracker goal={goal} checkIns={myCheckIns} today={data.today} />}

      {/* Checkpoints: the person's own curve for amount and count goals */}
      {s.checkpoints.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold">Checkpoints</h2>
          <p className="mt-1 text-sm text-muted">Your plan follows these instead of a straight line. They tick by themselves.</p>
          <ul className="mt-3 divide-y divide-ink/5">
            {s.checkpoints.map((c) => {
              const reached = s.actual >= Number(c.target_value);
              return (
                <li key={c.id} className="flex items-center gap-3 py-2.5">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${reached ? "bg-onpace text-white" : "bg-page text-muted"}`}>
                    {reached ? "✓" : "◎"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p>{c.title}</p>
                    <p className={`text-sm ${!reached && c.due_date < data.today ? "text-offtrack" : "text-muted"}`}>
                      {amount(goal, Number(c.target_value))} by {formatDate(c.due_date)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {/* Milestones and roadmap items */}
      {(goal.type === "milestones" || s.milestones.some((m) => m.target_value === null)) && (
        <Card>
          <h2 className="text-lg font-bold">{goal.type === "milestones" ? "Milestones" : "Roadmap"}</h2>
          <ul className="mt-3 space-y-1">
            {s.milestones.filter((m) => m.target_value === null).map((m) => (
              <li key={m.id}>
                <form action={toggleMilestone} className="flex items-center gap-4 py-2">
                  <input type="hidden" name="milestone_id" value={m.id} />
                  <input type="hidden" name="done" value={m.done_at ? "1" : "0"} />
                  <CheckButton done={Boolean(m.done_at)} disabled={!canCheckIn} label={m.title} />
                  <div>
                    <p className={`font-semibold ${m.done_at ? "text-ink/40 line-through" : ""}`}>{m.title}</p>
                    <p className={`text-sm ${!m.done_at && m.due_date < data.today ? "text-offtrack" : "text-muted"}`}>
                      {m.done_at
                        ? `Done ${formatDate(m.done_at.slice(0, 10))}`
                        : `${m.period === "month" ? formatDate(m.due_date, { month: "long" }) : `Q${Math.floor((Number(m.due_date.slice(5, 7)) - 1) / 3) + 1}`} · due ${formatDate(m.due_date)}`}
                    </p>
                  </div>
                </form>
              </li>
            ))}
          </ul>
          {canCheckIn && (
            <ActionForm action={addMilestone} submit="Add" className="mt-3 grid grid-cols-[1fr_auto_auto] gap-2 [&>p]:col-span-3" buttonClass="rounded-2xl bg-primary px-4 py-3 font-bold text-white">
              <input type="hidden" name="goal_id" value={goal.id} />
              <input name="title" placeholder="New milestone" className="min-w-0 rounded-2xl border border-ink/10 px-4 py-3" />
              <input name="due_date" type="date" className="w-36 rounded-2xl border border-ink/10 px-3 py-3" />
            </ActionForm>
          )}
        </Card>
      )}

      {/* This week's tasks */}
      {goal.type !== "milestones" && (canCheckIn || weekTasks.length > 0) && (
        <Card>
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold">This week</h2>
            <span className="text-muted">Week {yearInfo(data.today).week}</span>
          </div>
          {weekTasks.length === 0 && (
            <p className="mt-2 text-sm text-muted">
              Write the tasks you will do this week{goal.type === "count" ? `. Each one you tick adds 1 to your ${goal.unit || "count"}.` : "."}
            </p>
          )}
          <ul className="mt-2 space-y-1">
            {weekTasks.map((t) => (
              <li key={t.id} className="flex items-center gap-4 py-2">
                <form action={toggleTask}>
                  <input type="hidden" name="task_id" value={t.id} />
                  <CheckButton done={Boolean(t.done_at)} disabled={!canCheckIn} label={t.title} />
                </form>
                <div className="min-w-0 flex-1">
                  <p className={`font-semibold ${t.done_at ? "text-ink/40 line-through" : ""}`}>{t.title}</p>
                  <p className="text-sm text-muted">
                    {t.done_at
                      ? `Done ${new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(new Date(t.done_at))}`
                      : t.week_start > thisWeek
                        ? "Next week"
                        : `Planned by ${formatDate(addDays(thisWeek, 6), { weekday: "long" })}`}
                  </p>
                </div>
                {canCheckIn && (
                  <form action={deleteTask}>
                    <input type="hidden" name="task_id" value={t.id} />
                    <button className="text-sm text-muted hover:text-offtrack" aria-label="Delete task">✕</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          {canCheckIn && (
            <ActionForm action={addTask} submit="Add" className="mt-3 grid grid-cols-[1fr_auto_auto] gap-2 [&>p]:col-span-3" buttonClass="rounded-2xl bg-primary px-4 py-3 font-bold text-white">
              <input type="hidden" name="goal_id" value={goal.id} />
              <input name="title" placeholder="For example: Topic 24, evaluating LLM apps" className="min-w-0 rounded-2xl border border-ink/10 px-4 py-3" />
              <select name="week" className="rounded-2xl border border-ink/10 bg-white px-2 py-3 text-sm">
                <option value="this">This week</option>
                <option value="next">Next week</option>
              </select>
            </ActionForm>
          )}
        </Card>
      )}

      {/* Habit card with the 4-week grid */}
      {goal.habit_title && (
        <Card>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-bold">{goal.habit_title}</h2>
            {s.habit.streak > 0 && <span className="shrink-0 font-bold text-[#C2410C]">🔥 {s.habit.streak} {s.habit.streakUnit}s</span>}
          </div>
          {goal.habit_stack && <p className="mt-1 text-sm text-muted">{goal.habit_stack}</p>}
          {goal.two_minute_version && <p className="mt-1 text-sm text-muted">Busy day? {goal.two_minute_version}</p>}
          <HabitGrid dates={s.habitDates} today={data.today} start={goal.start_date} daily={goal.habit_frequency === "daily"} />
          <p className="mt-3 text-sm text-muted">
            Last 4 weeks. {s.habit.missedTwice ? "Missed twice. Do the 2-minute version today." : streakText(s) || "Missing once is fine. Never miss twice."}
          </p>
          {canCheckIn && data.today >= goal.start_date && (
            <form action={toggleHabit} className="mt-4">
              <input type="hidden" name="goal_id" value={goal.id} />
              <button className={`w-full rounded-2xl px-4 py-3 font-bold ${s.habit.doneToday ? "border border-ink/10 bg-white" : "bg-onpace text-white"}`}>
                {s.habit.doneToday ? "Done today. Tap to undo" : "Mark today as done"}
              </button>
            </form>
          )}
        </Card>
      )}

      {canEdit && (
        <form action={archiveGoal}>
          <input type="hidden" name="goal_id" value={goal.id} />
          <button className="w-full py-3 text-sm text-muted hover:text-offtrack">Archive this goal</button>
        </form>
      )}
    </div>
  );
}

function CheckButton({ done, disabled, label }: { done: boolean; disabled?: boolean; label: string }) {
  return (
    <button
      disabled={disabled}
      aria-label={done ? `Untick ${label}` : `Tick ${label}`}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 ${done ? "border-onpace bg-onpace text-white" : "border-ink/15 bg-white"}`}
    >
      {done && (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12l5 5L20 7" />
        </svg>
      )}
    </button>
  );
}

function HabitGrid({ dates, today, start, daily }: { dates: Set<string>; today: string; start: string; daily: boolean }) {
  const days = Array.from({ length: 28 }, (_, i) => addDays(today, i - 27));
  return (
    <div className="mt-4 grid grid-cols-14 gap-1.5">
      {days.map((d) => {
        let cls = "bg-page";
        if (d < start) cls = "bg-page";
        else if (dates.has(d)) cls = "bg-onpace";
        else if (daily && d < today) cls = "bg-offtrack";
        else if (d === today) cls = "border-2 border-dashed border-ink/20 bg-white";
        return <span key={d} title={formatDate(d)} className={`aspect-square rounded-md ${cls}`} />;
      })}
    </div>
  );
}

/** Month by month: the running total you planned versus what you have. */
function MonthlyTracker({ goal, checkIns, today }: { goal: GoalWithStats; checkIns: CheckIn[]; today: string }) {
  const startMonth = goal.start_date.slice(0, 7);
  const months: string[] = [];
  let mo = startMonth;
  while (mo <= goal.deadline.slice(0, 7) && months.length < 36) {
    months.push(mo);
    const [y, m] = mo.split("-").map(Number);
    mo = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  }
  const target = Number(goal.target_value);
  const lastDay = (mo: string) => {
    const [y, m] = mo.split("-").map(Number);
    return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  };
  const progress = checkIns.filter((c) => c.kind === "progress");
  const perMonth = target / months.length;
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold">Monthly tracker</h2>
        <span className="text-sm text-muted">about {money(goal.unit, perMonth)} a month</span>
      </div>
      <p className="mt-1 text-sm text-muted">Amounts are running totals. A month ticks once your total reaches its number.</p>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {months.map((mo, i) => {
          const end = lastDay(mo);
          // An even split each month, as in a monthly savings tracker.
          const plan = (target * (i + 1)) / months.length;
          const saved = progress.filter((c) => c.date <= end).reduce((sum, c) => sum + Number(c.value), 0);
          const started = mo <= today.slice(0, 7);
          const hit = started && saved >= plan - 0.5;
          return (
            <li key={mo} className={`rounded-2xl px-3 py-2.5 ${hit ? "bg-onpace/10" : "bg-page"}`}>
              <p className="flex items-center justify-between text-sm font-semibold">
                {formatDate(`${mo}-01`, { month: "short" })}
                {hit && <span className="text-onpace">✓</span>}
              </p>
              <p className="text-sm text-muted">{money(goal.unit, plan)}</p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
