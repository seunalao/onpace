// Loads everything the signed-in person can see, once per request.
// For a family of a few people this is small, so we load it all and
// do the maths in the app instead of writing many separate queries.
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient, signedInUser } from "@/lib/supabase/server";
import { loadAll } from "./load-all";
import { COUNT_FROM_TIME, addDays, todayIn, weekStart } from "./dates";
import {
  fromFirstDay,
  goalStats,
  summarize,
  type CheckIn,
  type Goal,
  type GoalStats,
  type Milestone,
  type Task,
} from "./pace";

export type Profile = {
  id: string;
  name: string;
  email: string;
  timezone: string;
  usage_mode: "individual" | "group";
  plan_title: string;
  focus_note: string;
  quarter_themes: string[];
};

export type WeeklyCheck = { id: string; owner_user_id: string; title: string; position: number };
export type WeeklyMark = { check_id: string; week_start: string };
export type Rhythm = { user_id: string; weekday: number; plan: string };

export type Group = {
  id: string;
  name: string;
  members_can_view: boolean;
  shared_goals: boolean;
  created_by: string;
};

export type Member = {
  id: string;
  group_id: string;
  user_id: string | null;
  invited_email: string;
  role: "admin" | "member";
  status: "invited" | "joined";
  shares_goals: boolean;
};

export type Person = {
  id: string;
  name: string;
  email: string;
  isMe: boolean;
  /** Can I see this person's goals? */
  visible: boolean;
  goals: GoalWithStats[];
  planTitle: string;
  focusNote: string;
  quarterThemes: string[];
  /** Roadmap items: their goals' milestones plus items not tied to a goal. */
  roadmap: (Milestone & { goal?: GoalWithStats })[];
  weeklyChecks: WeeklyCheck[];
  /** Ids of weekly checks ticked this week. */
  doneThisWeek: Set<string>;
  /** Weeks in a row with every check ticked (not counting this week unless complete). */
  fullWeeks: number;
  rhythm: string[]; // index 0 = Sunday
  summary: ReturnType<typeof summarize>;
};

export type GoalWithStats = Goal & { stats: GoalStats };

const PROFILE_COLS = "id, name, email, timezone, usage_mode, plan_title, focus_note, quarter_themes";

type Supabase = Awaited<ReturnType<typeof createClient>>;

// All the questions we ask the database, sent at the same time.
// Asking them one after another would mean waiting for a full trip to the
// database and back for every single one, which is what makes an app feel slow.
// Row Level Security only returns the rows this person is allowed to see,
// so no question needs the answer to another one first.
// Lists that keep growing go through loadAll, which gets past the 1,000 row limit.
function fetchEverything(supabase: Supabase) {
  // Marks from the last year or so. One spare week covers every time zone.
  const marksFrom = addDays(weekStart(todayIn("UTC")), -7 * 53);
  return Promise.all([
    supabase.from("profiles").select(PROFILE_COLS).overrideTypes<Profile[], { merge: false }>(),
    supabase.from("groups").select("*").limit(1).maybeSingle<Group>(),
    supabase.from("group_members").select("*").order("created_at").overrideTypes<Member[], { merge: false }>(),
    supabase.from("goals").select("*").eq("archived", false).order("created_at").overrideTypes<Goal[], { merge: false }>(),
    // "goals!inner" leaves out rows that belong to archived goals.
    loadAll((from, to) => supabase.from("check_ins").select("*, goals!inner()", { count: "exact" }).eq("goals.archived", false).order("created_at").order("id").range(from, to).overrideTypes<CheckIn[], { merge: false }>()),
    loadAll((from, to) => supabase.from("milestones").select("*", { count: "exact" }).order("due_date").order("position").order("id").range(from, to).overrideTypes<Milestone[], { merge: false }>()),
    loadAll((from, to) => supabase.from("tasks").select("*, goals!inner()", { count: "exact" }).eq("goals.archived", false).order("created_at").order("id").range(from, to).overrideTypes<Task[], { merge: false }>()),
    supabase.from("weekly_checks").select("id, owner_user_id, title, position").eq("archived", false).order("position").overrideTypes<WeeklyCheck[], { merge: false }>(),
    supabase.from("weekly_rhythm").select("*").overrideTypes<Rhythm[], { merge: false }>(),
    loadAll((from, to) => supabase
      .from("weekly_check_marks")
      .select("check_id, week_start, weekly_checks!inner()", { count: "exact" })
      .eq("weekly_checks.archived", false)
      .gte("week_start", marksFrom)
      // Ticks made while trying the app out, before the first day, do not count.
      .gte("created_at", COUNT_FROM_TIME)
      .order("week_start")
      .order("check_id")
      .range(from, to)
      .overrideTypes<WeeklyMark[], { merge: false }>()),
  ]);
}

export const loadApp = cache(async () => {
  const supabase = await createClient();
  const user = await signedInUser(supabase);
  if (!user) redirect("/login");

  let results = await fetchEverything(supabase);
  let myMembership = results[2].data?.find((m) => m.user_id === user.id) ?? null;
  // No group yet: join any group that invited me, then load again so the
  // group's people and goals show up straight away.
  if (!myMembership) {
    await supabase.rpc("accept_invites");
    const { data: joined } = await supabase
      .from("group_members")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle<Member>();
    if (joined) {
      results = await fetchEverything(supabase);
      myMembership = joined;
    }
  }

  const [
    { data: profileRows, error: profileError },
    { data: group },
    { data: memberRows },
    { data: goalRows },
    { data: checkIns },
    { data: milestones },
    { data: tasks },
    { data: checks },
    { data: rhythmRows },
    { data: marks },
  ] = results;

  const profiles = profileRows ?? [];
  const profile = profiles.find((p) => p.id === user.id);
  // Signed in but no profile: show what went wrong instead of sending the
  // person back to log in (which would bounce straight back here forever).
  if (!profile) {
    const reason = profileError
      ? `The database said: ${profileError.message}`
      : "Your account has no profile row.";
    redirect(`/setup-problem?reason=${encodeURIComponent(reason)}`);
  }
  const members = memberRows ?? [];
  const goals = (goalRows ?? []).map(fromFirstDay);

  const today = todayIn(profile.timezone || "Africa/Lagos");
  const withStats: GoalWithStats[] = goals.map((g) => ({
    ...g,
    stats: goalStats(g, checkIns ?? [], milestones ?? [], today),
  }));

  const groupGoals = withStats.filter((g) => g.owner_user_id === null);
  const thisWeek = weekStart(today);

  // People to show in the switcher: me first, then the others who joined.
  const joined = members.filter((m) => m.status === "joined" && m.user_id);
  const peopleIds = [user.id, ...joined.map((m) => m.user_id!).filter((id) => id !== user.id)];
  const people: Person[] = peopleIds.map((id) => {
    const p = profiles.find((x) => x.id === id);
    const membership = members.find((m) => m.user_id === id);
    const theirGoals = withStats.filter((g) => g.owner_user_id === id);
    const isMe = id === user.id;
    const visible = isMe || Boolean(group?.members_can_view && membership?.shares_goals);
    const theirChecks = (checks ?? []).filter((c) => c.owner_user_id === id);
    return {
      id,
      name: p?.name || p?.email || "Member",
      email: p?.email ?? "",
      isMe,
      visible,
      goals: theirGoals,
      summary: summarize(theirGoals.map((g) => g.stats)),
      planTitle: p?.plan_title ?? "",
      focusNote: p?.focus_note ?? "",
      quarterThemes: p?.quarter_themes ?? [],
      roadmap: (milestones ?? [])
        .filter((m) => (m.goal_id ? theirGoals.some((g) => g.id === m.goal_id) : m.owner_user_id === id))
        .map((m) => ({ ...m, goal: theirGoals.find((g) => g.id === m.goal_id) })),
      weeklyChecks: theirChecks,
      doneThisWeek: new Set(
        (marks ?? []).filter((m) => m.week_start === thisWeek && theirChecks.some((c) => c.id === m.check_id)).map((m) => m.check_id),
      ),
      fullWeeks: fullWeekStreak(theirChecks, marks ?? [], thisWeek),
      rhythm: Array.from({ length: 7 }, (_, d) => rhythmRows?.find((r) => r.user_id === id && r.weekday === d)?.plan ?? ""),
    };
  });

  return {
    supabase,
    user,
    profile,
    today,
    group,
    myMembership,
    members,
    people,
    me: people[0],
    goals: withStats,
    groupGoals,
    groupSummary: summarize(groupGoals.map((g) => g.stats)),
    // The whole group's %: the average across all goals in the group.
    allSummary: summarize(withStats.map((g) => g.stats)),
    checkIns: checkIns ?? [],
    tasks: tasks ?? [],
    milestones: milestones ?? [],
  };
});

export type AppData = Awaited<ReturnType<typeof loadApp>>;

/** How many weeks in a row every weekly check was ticked. */
function fullWeekStreak(checks: WeeklyCheck[], marks: WeeklyMark[], thisWeek: string) {
  if (!checks.length) return 0;
  const full = (w: string) => checks.every((c) => marks.some((m) => m.check_id === c.id && m.week_start === w));
  let n = 0;
  let w = full(thisWeek) ? thisWeek : addDays(thisWeek, -7);
  while (full(w) && n < 52) {
    n++;
    w = addDays(w, -7);
  }
  return n;
}

/** Who owns a goal, in words. */
export function ownerName(data: AppData, goal: Goal) {
  if (!goal.owner_user_id) return data.group?.name ?? "Group";
  return data.people.find((p) => p.id === goal.owner_user_id)?.name ?? "Member";
}
