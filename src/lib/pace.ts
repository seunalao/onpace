// The maths from section 5 of the brief. No database code here,
// just plain functions, so the app and the daily email share them.
import { COUNT_FROM, addDays, daysBetween, weekStart } from "./dates";

export type GoalType = "amount" | "count" | "habit" | "milestones";
export type Status = "upcoming" | "onpace" | "behind" | "offtrack" | "done";

export type Goal = {
  id: string;
  owner_user_id: string | null;
  group_id: string | null;
  created_by: string;
  title: string;
  type: GoalType;
  area: string;
  target_value: number;
  unit: string;
  start_date: string;
  deadline: string;
  identity_statement: string;
  habit_title: string;
  habit_frequency: "daily" | "weekly";
  habit_times: number;
  habit_stack: string;
  two_minute_version: string;
  archived: boolean;
};

export type CheckIn = {
  id: string;
  goal_id: string;
  user_id: string;
  kind: "habit" | "progress";
  date: string;
  value: number;
  note: string;
  task_id: string | null;
};

/**
 * A roadmap item. It can belong to a goal or just to a person.
 * With target_value it is a checkpoint: "have this much by the due date".
 */
export type Milestone = {
  id: string;
  goal_id: string | null;
  owner_user_id: string | null;
  title: string;
  due_date: string;
  done_at: string | null;
  period: "quarter" | "month" | null;
  target_value: number | null;
  position: number;
};

export type Task = {
  id: string;
  goal_id: string;
  week_start: string;
  title: string;
  done_at: string | null;
};

export const STATUS_LABEL: Record<Status, string> = {
  upcoming: "Not started",
  onpace: "On pace",
  behind: "Behind",
  offtrack: "Off track",
  done: "Done",
};

/** A goal never starts counting before COUNT_FROM, whatever date was saved. */
export function fromFirstDay(goal: Goal): Goal {
  return goal.start_date < COUNT_FROM && goal.deadline > COUNT_FROM ? { ...goal, start_date: COUNT_FROM } : goal;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** The even plan: how much per day, week and month. */
export function evenPlan(
  target: number,
  start: string,
  deadline: string,
) {
  const totalDays = Math.max(1, daysBetween(start, deadline) + 1);
  const totalWeeks = Math.max(1, Math.round(totalDays / 7));
  const totalMonths = Math.max(1, Math.round(totalDays / 30.4375));
  return {
    totalDays,
    totalWeeks,
    totalMonths,
    perDay: target / totalDays,
    perWeek: target / totalWeeks,
    perMonth: target / totalMonths,
    // For counts: "1 every N days".
    everyNDays: target > 0 ? totalDays / target : 0,
  };
}

/** Target for a habit goal: total sessions in the whole period. */
export function habitTarget(
  frequency: "daily" | "weekly",
  times: number,
  start: string,
  deadline: string,
) {
  const p = evenPlan(1, start, deadline);
  return frequency === "daily" ? p.totalDays : p.totalWeeks * times;
}

/** Habit streaks and the "never miss twice" check. */
export function habitStats(goal: Goal, habitDates: Set<string>, today: string) {
  const started = (d: string) => d >= goal.start_date;
  const doneToday = habitDates.has(today);

  if (goal.habit_frequency === "daily") {
    let streak = 0;
    let day = doneToday ? today : addDays(today, -1);
    while (habitDates.has(day) && started(day)) {
      streak++;
      day = addDays(day, -1);
    }
    const y1 = addDays(today, -1);
    const y2 = addDays(today, -2);
    const missedTwice =
      !doneToday && started(y2) && !habitDates.has(y1) && !habitDates.has(y2);
    return { doneToday, streak, streakUnit: "day" as const, missedTwice, thisWeek: 0, dueToday: true };
  }

  // Weekly habits: count sessions per week (weeks start on Monday).
  const perWeek = new Map<string, number>();
  for (const d of habitDates) {
    const w = weekStart(d);
    perWeek.set(w, (perWeek.get(w) ?? 0) + 1);
  }
  const times = goal.habit_times;
  const thisWeekStart = weekStart(today);
  const thisWeek = perWeek.get(thisWeekStart) ?? 0;
  const met = (w: string) => (perWeek.get(w) ?? 0) >= times;

  let streak = 0;
  let w = met(thisWeekStart) ? thisWeekStart : addDays(thisWeekStart, -7);
  while (met(w)) {
    streak++;
    w = addDays(w, -7);
  }
  const w1 = addDays(thisWeekStart, -7);
  const w2 = addDays(thisWeekStart, -14);
  // Only full weeks can be missed. A goal that starts on a Friday gets
  // until the end of its first full week.
  const missedTwice =
    !met(thisWeekStart) && w2 >= goal.start_date && !met(w1) && !met(w2);
  return {
    doneToday,
    streak,
    streakUnit: "week" as const,
    missedTwice,
    thisWeek,
    dueToday: thisWeek < times || doneToday,
  };
}

export type GoalStats = ReturnType<typeof goalStats>;

/** Everything the screens need to know about one goal. */
export function goalStats(
  goal: Goal,
  checkIns: CheckIn[],
  milestones: Milestone[],
  today: string,
) {
  const notStarted = today < goal.start_date;
  // Anything logged before the start date stays saved but does not count.
  const mine = notStarted ? [] : checkIns.filter((c) => c.goal_id === goal.id && c.date >= goal.start_date);
  const habitDates = new Set(mine.filter((c) => c.kind === "habit").map((c) => c.date));
  // Goals without a tiny habit have nothing to tick, so no streak and no misses.
  const habit =
    !notStarted && (goal.habit_title || goal.type === "habit")
      ? habitStats(goal, habitDates, today)
      : { doneToday: false, streak: 0, streakUnit: "day" as const, missedTwice: false, thisWeek: 0, dueToday: false };
  const goalMilestones = milestones
    .filter((m) => m.goal_id === goal.id)
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  // Time passed: elapsed = clamp((today - start) / (deadline - start), 0, 1)
  const elapsed = clamp(
    daysBetween(goal.start_date, today) / Math.max(1, daysBetween(goal.start_date, goal.deadline)),
    0,
    1,
  );

  let target: number;
  let actual: number;
  let expectedShare = elapsed; // share of the target you should have by now
  let checkpoints: Milestone[] = [];

  if (goal.type === "habit") {
    // A habit's total can be set by hand (for example 36 workouts a quarter = 144),
    // otherwise it comes from how often: every day, or N times a week.
    target =
      Number(goal.target_value) > 0
        ? Number(goal.target_value)
        : habitTarget(goal.habit_frequency, goal.habit_times, goal.start_date, goal.deadline);
    actual = habitDates.size;
    checkpoints = goalMilestones.filter((m) => m.target_value !== null);
    if (checkpoints.length && target > 0) {
      expectedShare = planCurve(goal, checkpoints, today) / target;
    }
  } else if (goal.type === "milestones") {
    target = goalMilestones.length;
    actual = notStarted ? 0 : goalMilestones.filter((m) => m.done_at).length;
    // For milestones, "should be done by now" means everything due by today.
    expectedShare = target ? goalMilestones.filter((m) => m.due_date <= today).length / target : 0;
  } else {
    target = Number(goal.target_value);
    actual = mine.filter((c) => c.kind === "progress").reduce((sum, c) => sum + Number(c.value), 0);
    // Planned checkpoints (for example "300 sign-ups by June") replace the
    // straight-line plan with the person's own curve.
    checkpoints = goalMilestones.filter((m) => m.target_value !== null);
    if (checkpoints.length && target > 0) {
      expectedShare = planCurve(goal, checkpoints, today) / target;
    }
  }

  if (notStarted) expectedShare = 0;

  const progress = target > 0 ? clamp(actual / target, 0, 1) : 0;
  const expectedNow = target * expectedShare;
  const gap = actual - expectedNow; // positive means ahead
  const daysLeft = Math.max(0, daysBetween(notStarted ? goal.start_date : today, goal.deadline));
  const weeksLeft = Math.max(1, Math.round(daysLeft / 7));
  const plan = evenPlan(target, goal.start_date, goal.deadline);
  // Catch-up plan: new_weekly = (target - actual) / weeks_left.
  // With checkpoints, aim for the next checkpoint you have not reached.
  const nextCheckpoint = checkpoints.find((m) => m.due_date >= today && Number(m.target_value) > actual);
  const catchUpWeekly = nextCheckpoint
    ? Math.max(0, (Number(nextCheckpoint.target_value) - actual) / Math.max(1, Math.round(daysBetween(today, nextCheckpoint.due_date) / 7)))
    : Math.max(0, (target - actual) / weeksLeft);

  const behindBy = expectedShare - progress; // as a share, 0.15 = 15 points
  let status: Status;
  if (notStarted) status = "upcoming";
  else if (target > 0 && actual >= target) status = "done";
  else if (today > goal.deadline || behindBy > 0.15 || habit.missedTwice) status = "offtrack";
  else if (behindBy > 0.03) status = "behind";
  else status = "onpace";

  const nextMilestone = goalMilestones.find((m) => !m.done_at && m.target_value === null);

  return {
    target,
    actual,
    progress,
    elapsed,
    expectedShare,
    expectedNow,
    gap,
    daysLeft,
    weeksLeft,
    plan,
    catchUpWeekly,
    status,
    habit,
    habitDates,
    milestones: goalMilestones,
    checkpoints,
    nextCheckpoint,
    nextMilestone,
  };
}

/**
 * Where you should be on a date, following the checkpoints:
 * a straight line from one checkpoint to the next.
 */
export function planCurve(goal: Goal, checkpoints: Milestone[], date: string) {
  const knots: [string, number][] = [[goal.start_date, 0]];
  for (const c of [...checkpoints].sort((a, b) => a.due_date.localeCompare(b.due_date))) {
    knots.push([c.due_date, Number(c.target_value)]);
  }
  const last = knots[knots.length - 1];
  if (last[0] < goal.deadline) knots.push([goal.deadline, Number(goal.target_value) || last[1]]);
  // On day one, a checkpoint due that same day (a starting point) already counts.
  if (date <= goal.start_date) {
    return date < goal.start_date ? 0 : Math.max(...knots.filter((k) => k[0] <= date).map((k) => k[1]));
  }
  for (let i = 1; i < knots.length; i++) {
    const [d0, v0] = knots[i - 1];
    const [d1, v1] = knots[i];
    if (date <= d1) {
      const span = Math.max(1, daysBetween(d0, d1));
      return v0 + ((v1 - v0) * daysBetween(d0, date)) / span;
    }
  }
  return knots[knots.length - 1][1];
}

/** Average progress and status counts for a set of goals. */
export function summarize(stats: GoalStats[]) {
  // Goals that have not started do not pull the average down.
  const started = stats.filter((g) => g.status !== "upcoming");
  const n = started.length;
  const progress = n ? started.reduce((s, g) => s + g.progress, 0) / n : 0;
  const expected = n ? started.reduce((s, g) => s + g.expectedShare, 0) / n : 0;
  const count = (st: Status) => stats.filter((g) => g.status === st).length;
  const counts = {
    upcoming: count("upcoming"),
    onpace: count("onpace"),
    behind: count("behind"),
    offtrack: count("offtrack"),
    done: count("done"),
  };
  let status: Status = "onpace";
  const behindBy = expected - progress;
  if (!n && stats.length) status = "upcoming";
  else if (n && counts.done === n) status = "done";
  else if (behindBy > 0.15) status = "offtrack";
  else if (behindBy > 0.03) status = "behind";
  return { goals: stats.length, progress, expected, counts, status };
}

/** "1 on pace, 1 behind, 1 off track" */
export function countsText(counts: Record<Status, number>) {
  const parts = (["onpace", "behind", "offtrack", "done", "upcoming"] as Status[])
    .filter((s) => counts[s] > 0)
    .map((s) => `${counts[s]} ${STATUS_LABEL[s].toLowerCase()}`);
  return parts.join(", ") || "No goals yet";
}
