// Loads everything the signed-in person can see, once per request.
// For a family of a few people this is small, so we load it all and
// do the maths in the app instead of writing many separate queries.
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "./dates";
import {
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
};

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
  summary: ReturnType<typeof summarize>;
};

export type GoalWithStats = Goal & { stats: GoalStats };

export const loadApp = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, email, timezone, usage_mode")
    .eq("id", user.id)
    .single<Profile>();
  if (!profile) redirect("/login");

  // My place in a group. If I have none yet, join any group that invited me.
  let { data: myMembership } = await supabase
    .from("group_members")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle<Member>();
  if (!myMembership) {
    await supabase.rpc("accept_invites");
    ({ data: myMembership } = await supabase
      .from("group_members")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle<Member>());
  }

  let group: Group | null = null;
  let members: Member[] = [];
  let profiles: Profile[] = [profile];
  if (myMembership) {
    const [{ data: g }, { data: m }] = await Promise.all([
      supabase.from("groups").select("*").eq("id", myMembership.group_id).single<Group>(),
      supabase
        .from("group_members")
        .select("*")
        .eq("group_id", myMembership.group_id)
        .order("created_at")
        .overrideTypes<Member[], { merge: false }>(),
    ]);
    group = g;
    members = m ?? [];
    const ids = members.map((x) => x.user_id).filter(Boolean) as string[];
    const { data: p } = await supabase
      .from("profiles")
      .select("id, name, email, timezone, usage_mode")
      .in("id", ids)
      .overrideTypes<Profile[], { merge: false }>();
    profiles = p ?? [profile];
  }

  // Goals: Row Level Security only returns the ones I may see.
  const { data: goalRows } = await supabase
    .from("goals")
    .select("*")
    .eq("archived", false)
    .order("created_at")
    .overrideTypes<Goal[], { merge: false }>();
  const goals = goalRows ?? [];
  const goalIds = goals.map((g) => g.id);

  const [{ data: checkIns }, { data: milestones }, { data: tasks }] = await Promise.all([
    supabase.from("check_ins").select("*").in("goal_id", goalIds).overrideTypes<CheckIn[], { merge: false }>(),
    supabase.from("milestones").select("*").in("goal_id", goalIds).overrideTypes<Milestone[], { merge: false }>(),
    supabase.from("tasks").select("*").in("goal_id", goalIds).order("created_at").overrideTypes<Task[], { merge: false }>(),
  ]);

  const today = todayIn(profile.timezone || "Africa/Lagos");
  const withStats: GoalWithStats[] = goals.map((g) => ({
    ...g,
    stats: goalStats(g, checkIns ?? [], milestones ?? [], today),
  }));

  const groupGoals = withStats.filter((g) => g.owner_user_id === null);

  // People to show in the switcher: me first, then the others who joined.
  const joined = members.filter((m) => m.status === "joined" && m.user_id);
  const peopleIds = [user.id, ...joined.map((m) => m.user_id!).filter((id) => id !== user.id)];
  const people: Person[] = peopleIds.map((id) => {
    const p = profiles.find((x) => x.id === id);
    const membership = members.find((m) => m.user_id === id);
    const theirGoals = withStats.filter((g) => g.owner_user_id === id);
    const isMe = id === user.id;
    return {
      id,
      name: p?.name || p?.email || "Member",
      email: p?.email ?? "",
      isMe,
      visible: isMe || Boolean(group?.members_can_view && membership?.shares_goals),
      goals: theirGoals,
      summary: summarize(theirGoals.map((g) => g.stats)),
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
  };
});

export type AppData = Awaited<ReturnType<typeof loadApp>>;

/** Who owns a goal, in words. */
export function ownerName(data: AppData, goal: Goal) {
  if (!goal.owner_user_id) return data.group?.name ?? "Group";
  return data.people.find((p) => p.id === goal.owner_user_id)?.name ?? "Member";
}
