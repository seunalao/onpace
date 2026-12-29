// Turns numbers into the words shown on the screens.
import { formatDate } from "./dates";
import type { Goal, GoalStats } from "./pace";

const round1 = (n: number) => Math.round(n * 10) / 10;

export function money(unit: string, n: number) {
  return `${unit}${Math.round(n).toLocaleString("en-GB")}`;
}

/** A value in the goal's own unit: "₦4,900,000", "23 topics", "12 days". */
export function amount(goal: Goal, n: number) {
  if (goal.type === "amount") return money(goal.unit || "₦", n);
  if (goal.type === "count") return `${round1(n).toLocaleString("en-GB")} ${goal.unit}`.trim();
  if (goal.type === "habit") {
    const word = goal.habit_frequency === "daily" ? "day" : "session";
    return `${Math.round(n)} ${Math.round(n) === 1 ? word : word + "s"}`;
  }
  return `${Math.round(n)} milestone${Math.round(n) === 1 ? "" : "s"}`;
}

/** The grey line under the title: "₦4,900,000 saved", "23 of 40 topics". */
export function progressLine(goal: Goal, s: GoalStats) {
  if (goal.type === "amount") {
    return `${money(goal.unit || "₦", s.actual)} ${goal.area === "Financial" ? "saved" : "so far"}`;
  }
  if (goal.type === "count") return `${round1(s.actual)} of ${amount(goal, s.target)}`;
  if (goal.type === "habit") {
    const word = goal.habit_frequency === "daily" ? "days" : "sessions";
    return `${s.actual} of ${s.target} ${word}`;
  }
  return `${s.actual} of ${s.target} milestones done`;
}

export function streakText(s: GoalStats) {
  if (!s.habit.streak) return "";
  return `${s.habit.streak}-${s.habit.streakUnit} streak`;
}

/** The hint under the pace bar. */
export function paceLine(goal: Goal, s: GoalStats) {
  if (s.status === "upcoming") return `Starts on ${formatDate(goal.start_date, { day: "numeric", month: "long" })}`;
  if (s.status === "done") return "Goal reached. Well done!";
  if (s.habit.missedTwice) {
    return goal.two_minute_version
      ? `Missed ${goal.habit_title || "the habit"} twice. Try: ${goal.two_minute_version}`
      : `Missed ${goal.habit_title || "the habit"} twice. A tiny version today counts`;
  }
  if (goal.type === "milestones") {
    return s.nextMilestone ? `Next: ${s.nextMilestone.title}` : "Add your milestones";
  }
  if (goal.type === "habit") {
    return streakText(s) || "Start your streak today";
  }
  const gapAbs = Math.abs(s.gap);
  const small = goal.type === "amount" ? gapAbs < 1 : gapAbs < 0.05;
  if (small) return "Right on plan. Keep going";
  if (s.gap > 0) {
    return `${amount(goal, gapAbs)} ahead of plan`;
  }
  if (goal.type === "amount" && goal.area !== "Financial") return `${amount(goal, gapAbs)} behind plan`;
  const catchUp =
    goal.type === "amount"
      ? `New weekly target ${money(goal.unit || "₦", s.catchUpWeekly)}`
      : `About ${round1(s.catchUpWeekly)} a week to catch up`;
  return `${amount(goal, gapAbs)} behind. ${catchUp}`;
}

export function percent(n: number) {
  return `${Math.round(n * 100)}%`;
}
