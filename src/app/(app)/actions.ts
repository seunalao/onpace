"use server";

// Everything that changes data from the signed-in screens.
// Each function runs on the server. Row Level Security in Supabase
// double checks that you are allowed to make the change.
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, signedInUser } from "@/lib/supabase/server";
import { COUNT_FROM_TIME, addDays, hasBegun, todayIn, weekStart } from "@/lib/dates";
import { emailConfigured, emailLayout, esc, sendEmail } from "@/lib/email";
import { PLAN_END, PLAN_START, PLANS } from "@/lib/plans-2027";

export type FormState = { error?: string; ok?: string };

async function session() {
  const supabase = await createClient();
  const user = await signedInUser(supabase);
  if (!user) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("name, email, timezone")
    .eq("id", user.id)
    .single();
  const today = todayIn(profile?.timezone || "Africa/Lagos");
  return { supabase, user, profile, today };
}

function refresh() {
  revalidatePath("/", "layout");
}

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(String(f.get(k) ?? "").replace(/[^0-9.\-]/g, ""));

// ---------------------------------------------------------------------------
// Step 3: groups and invites
// ---------------------------------------------------------------------------

export async function saveGroup(_prev: FormState, f: FormData): Promise<FormState> {
  const { supabase } = await session();
  const name = text(f, "name");
  const canView = f.get("members_can_view") === "on";
  const shared = f.get("shared_goals") === "on";
  if (!name) return { error: "Please give your group a name." };

  const groupId = text(f, "group_id");
  if (groupId) {
    const { error } = await supabase
      .from("groups")
      .update({ name, members_can_view: canView, shared_goals: shared })
      .eq("id", groupId);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.rpc("create_group", {
      group_name: name,
      can_view: canView,
      shared,
    });
    if (error) return { error: error.message };
  }
  refresh();
  return { ok: "Saved" };
}

async function siteUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return `${h.get("x-forwarded-proto") ?? "http"}://${host}`;
}

export async function inviteMember(_prev: FormState, f: FormData): Promise<FormState> {
  const { supabase, profile } = await session();
  const email = text(f, "email").toLowerCase();
  const groupId = text(f, "group_id");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Please enter a valid email." };

  const { count } = await supabase
    .from("group_members")
    .select("id", { count: "exact", head: true })
    .eq("group_id", groupId);
  if ((count ?? 0) >= 8) return { error: "A group can have up to 8 people." };

  const { error } = await supabase
    .from("group_members")
    .insert({ group_id: groupId, invited_email: email });
  if (error) {
    return { error: error.message.includes("duplicate") ? "That email is already invited." : error.message };
  }

  // Send an invite email if Gmail sending is set up. Otherwise the
  // person can simply sign up with this email and they join automatically.
  let note = `Invited. Ask them to sign up at Onpace with ${email}.`;
  if (emailConfigured()) {
    const { data: group } = await supabase.from("groups").select("name").eq("id", groupId).single();
    const url = await siteUrl();
    const who = profile?.name || "Someone";
    try {
      await sendEmail(
        email,
        `${who} invited you to ${group?.name ?? "a group"} on Onpace`,
        emailLayout(
          `Join ${group?.name ?? "the group"} on Onpace`,
          `<p>${esc(who)} wants to grow with you this year. Onpace turns big goals into tiny weekly steps you can see together.</p><p>Sign up with <b>${esc(email)}</b> and you will join the group straight away.</p>`,
          `${url}/signup`,
        ),
        `${who} invited you to ${group?.name} on Onpace. Sign up with ${email} at ${url}/signup`,
      );
      note = `Invite sent to ${email}.`;
    } catch {
      // The invite is saved even if the email fails.
    }
  }
  refresh();
  return { ok: note };
}

export async function removeMember(f: FormData) {
  const { supabase } = await session();
  await supabase.from("group_members").delete().eq("id", text(f, "member_id"));
  refresh();
}

export async function setSharing(f: FormData) {
  const { supabase, user } = await session();
  await supabase
    .from("group_members")
    .update({ shares_goals: f.get("shares_goals") === "on" })
    .eq("user_id", user.id);
  refresh();
}

// ---------------------------------------------------------------------------
// Step 4: new goals
// ---------------------------------------------------------------------------

export async function createGoal(_prev: FormState, f: FormData): Promise<FormState> {
  const { supabase, user } = await session();
  const type = text(f, "type") as "amount" | "count" | "habit" | "milestones";
  const title = text(f, "title");
  const start = text(f, "start_date");
  const deadline = text(f, "deadline");
  const forGroup = text(f, "owner") === "group";
  const groupId = text(f, "group_id") || null;

  if (!title) return { error: "Give your goal a name." };
  if (!["amount", "count", "habit", "milestones"].includes(type)) return { error: "Pick a goal type." };
  if (!start || !deadline || deadline <= start) return { error: "The deadline must be after the start date." };

  const target = num(f, "target_value");
  if ((type === "amount" || type === "count") && !(target > 0)) return { error: "Enter a target above zero." };

  let milestones: { title: string; due_date: string }[] = [];
  if (type === "milestones") {
    try {
      milestones = (JSON.parse(text(f, "milestones") || "[]") as { title: string; due_date: string }[])
        .filter((m) => m.title.trim() && m.due_date);
    } catch {
      milestones = [];
    }
    if (!milestones.length) return { error: "Add at least one milestone with a date." };
  }

  const frequency = text(f, "habit_frequency") === "weekly" ? "weekly" : "daily";
  const times = Math.min(7, Math.max(1, Math.round(num(f, "habit_times") || 1)));

  const { data: goal, error } = await supabase
    .from("goals")
    .insert({
      owner_user_id: forGroup ? null : user.id,
      group_id: groupId,
      created_by: user.id,
      title,
      type,
      area: text(f, "area") || "Other",
      target_value: type === "amount" || type === "count" ? target : 0,
      unit: type === "amount" ? text(f, "currency") || "₦" : type === "count" ? text(f, "unit") || "times" : "",
      start_date: start,
      deadline,
      identity_statement: text(f, "identity_statement"),
      habit_title: text(f, "habit_title"),
      habit_frequency: frequency,
      habit_times: frequency === "daily" ? 1 : times,
      habit_stack: text(f, "habit_stack"),
      two_minute_version: text(f, "two_minute_version"),
    })
    .select("id")
    .single();
  if (error || !goal) return { error: error?.message ?? "Could not save the goal." };

  if (milestones.length) {
    await supabase
      .from("milestones")
      .insert(milestones.map((m) => ({ goal_id: goal.id, title: m.title.trim(), due_date: m.due_date })));
  }
  refresh();
  redirect(`/goals/${goal.id}`);
}

export async function archiveGoal(f: FormData) {
  const { supabase } = await session();
  await supabase.from("goals").update({ archived: true }).eq("id", text(f, "goal_id"));
  refresh();
  redirect("/me");
}

// ---------------------------------------------------------------------------
// Step 5 and 6: check-ins, tasks and milestones
// ---------------------------------------------------------------------------

/** Ticks or unticks today's tiny habit. */
export async function toggleHabit(f: FormData) {
  const { supabase, user, today } = await session();
  const goalId = text(f, "goal_id");
  const date = text(f, "date") || today;
  if (date > today || !hasBegun(date)) return;
  const { data: existing } = await supabase
    .from("check_ins")
    .select("id")
    .eq("goal_id", goalId)
    .eq("user_id", user.id)
    .eq("kind", "habit")
    .eq("date", date)
    .maybeSingle();
  if (existing) {
    await supabase.from("check_ins").delete().eq("id", existing.id);
  } else {
    await supabase
      .from("check_ins")
      .insert({ goal_id: goalId, user_id: user.id, kind: "habit", date, value: 1 });
  }
  refresh();
}

/** Logs an amount saved or a count done. */
export async function logProgress(_prev: FormState, f: FormData): Promise<FormState> {
  const { supabase, user, today } = await session();
  if (!hasBegun(today)) return { error: "Counting starts on 1 January." };
  const value = num(f, "value");
  if (!value) return { error: "Enter a number." };
  const { error } = await supabase.from("check_ins").insert({
    goal_id: text(f, "goal_id"),
    user_id: user.id,
    kind: "progress",
    date: text(f, "date") || today,
    value,
    note: text(f, "note"),
  });
  if (error) return { error: error.message };
  refresh();
  return { ok: "Logged" };
}

export async function deleteCheckIn(f: FormData) {
  const { supabase } = await session();
  await supabase.from("check_ins").delete().eq("id", text(f, "check_in_id"));
  refresh();
}

export async function addTask(_prev: FormState, f: FormData): Promise<FormState> {
  const { supabase, today } = await session();
  const title = text(f, "title");
  if (!title) return { error: "Write the task first." };
  const week = text(f, "week") === "next" ? addDays(weekStart(today), 7) : weekStart(today);
  const { error } = await supabase
    .from("tasks")
    .insert({ goal_id: text(f, "goal_id"), title, week_start: week });
  if (error) return { error: error.message };
  refresh();
  return { ok: "Added" };
}

/** Ticks a weekly task. For count goals, a done task also counts as 1. */
export async function toggleTask(f: FormData) {
  const { supabase, user, today } = await session();
  const taskId = text(f, "task_id");
  const { data: task } = await supabase
    .from("tasks")
    .select("id, goal_id, title, done_at, goals(type)")
    .eq("id", taskId)
    .single();
  if (!task) return;
  const goalType = (task.goals as unknown as { type: string } | null)?.type;

  if (task.done_at) {
    await supabase.from("tasks").update({ done_at: null }).eq("id", taskId);
    await supabase.from("check_ins").delete().eq("task_id", taskId);
  } else {
    if (!hasBegun(today)) return;
    await supabase.from("tasks").update({ done_at: new Date().toISOString() }).eq("id", taskId);
    if (goalType === "count") {
      await supabase.from("check_ins").insert({
        goal_id: task.goal_id,
        user_id: user.id,
        kind: "progress",
        date: today,
        value: 1,
        note: task.title,
        task_id: taskId,
      });
    }
  }
  refresh();
}

export async function deleteTask(f: FormData) {
  const { supabase } = await session();
  await supabase.from("tasks").delete().eq("id", text(f, "task_id"));
  refresh();
}

export async function toggleMilestone(f: FormData) {
  const { supabase, today } = await session();
  const id = text(f, "milestone_id");
  const done = f.get("done") === "1";
  // Before the first day you can untick, but not tick.
  if (!done && !hasBegun(today)) return;
  await supabase
    .from("milestones")
    .update({ done_at: done ? null : new Date().toISOString() })
    .eq("id", id);
  refresh();
}

export async function addMilestone(_prev: FormState, f: FormData): Promise<FormState> {
  const { supabase } = await session();
  const title = text(f, "title");
  const due = text(f, "due_date");
  if (!title || !due) return { error: "Add a title and a date." };
  const { error } = await supabase
    .from("milestones")
    .insert({ goal_id: text(f, "goal_id"), title, due_date: due });
  if (error) return { error: error.message };
  refresh();
  return { ok: "Added" };
}

// ---------------------------------------------------------------------------
// Step 7: cheers and nudges
// ---------------------------------------------------------------------------

export async function sendCheer(_prev: FormState, f: FormData): Promise<FormState> {
  const { supabase, user } = await session();
  const kind = text(f, "kind") === "nudge" ? "nudge" : "cheer";
  const { error } = await supabase.from("cheers").insert({
    from_user_id: user.id,
    to_user_id: text(f, "to_user_id"),
    goal_id: text(f, "goal_id") || null,
    kind,
  });
  if (error) return { error: error.message };
  refresh();
  return { ok: kind === "cheer" ? "Cheer sent!" : "Nudge sent!" };
}

// ---------------------------------------------------------------------------
// Step 8: reminder settings
// ---------------------------------------------------------------------------

export async function saveReminders(_prev: FormState, f: FormData): Promise<FormState> {
  const { supabase, user } = await session();
  const email = text(f, "email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Please enter a valid email." };
  const on = (k: string) => f.get(k) === "on";
  const { error } = await supabase.from("notification_settings").upsert({
    user_id: user.id,
    email,
    daily: on("daily"),
    weekly: on("weekly"),
    monthly: on("monthly"),
    quarterly: on("quarterly"),
    weekly_day: Math.min(6, Math.max(0, Math.round(num(f, "weekly_day")))),
    include_steps: on("include_steps"),
    include_pace: on("include_pace"),
    include_alerts: on("include_alerts"),
    include_group: on("include_group"),
  });
  if (error) return { error: error.message };
  refresh();
  return { ok: "Saved" };
}

export async function updateName(_prev: FormState, f: FormData): Promise<FormState> {
  const { supabase, user } = await session();
  const name = text(f, "name");
  if (!name) return { error: "Please add your name." };
  const { error } = await supabase.from("profiles").update({ name }).eq("id", user.id);
  if (error) return { error: error.message };
  refresh();
  return { ok: "Saved" };
}

// ---------------------------------------------------------------------------
// Yearly plans: roadmap, weekly checklist, weekly rhythm
// ---------------------------------------------------------------------------

/** Loads one of the 2027 plans into MY account. Safe to tap twice. */
export async function importPlan(f: FormData) {
  const { supabase, user } = await session();
  const plan = PLANS.find((p) => p.key === text(f, "plan"));
  if (!plan) return;

  const { data: existingGoals } = await supabase
    .from("goals")
    .select("id, title")
    .eq("owner_user_id", user.id)
    .eq("archived", false);
  const have = new Set((existingGoals ?? []).map((g) => g.title));

  for (const g of plan.goals) {
    if (have.has(g.title)) continue;
    const { data: goal, error } = await supabase
      .from("goals")
      .insert({
        owner_user_id: user.id,
        created_by: user.id,
        title: g.title,
        type: g.type,
        area: g.area,
        target_value: g.target ?? 0,
        unit: g.unit ?? "",
        start_date: PLAN_START,
        deadline: PLAN_END,
        identity_statement: g.identity ?? "",
        habit_title: g.habit.title,
        habit_frequency: g.habit.frequency,
        habit_times: g.habit.frequency === "daily" ? 1 : g.habit.times ?? 1,
        habit_stack: g.habit.stack ?? "",
      })
      .select("id")
      .single();
    if (error || !goal) continue;
    if (g.startValue) {
      await supabase.from("check_ins").insert({
        goal_id: goal.id,
        user_id: user.id,
        kind: "progress",
        date: PLAN_START,
        value: g.startValue,
        note: "Starting point",
      });
    }
    if (g.items.length) {
      await supabase.from("milestones").insert(
        g.items.map((it, i) => ({
          goal_id: goal.id,
          title: it.title,
          due_date: it.due,
          period: it.period,
          target_value: it.value ?? null,
          position: i,
        })),
      );
    }
  }

  // Roadmap items that are not tied to one goal.
  const { data: existingItems } = await supabase
    .from("milestones")
    .select("title")
    .eq("owner_user_id", user.id)
    .is("goal_id", null);
  const haveItems = new Set((existingItems ?? []).map((i) => i.title));
  const newItems = plan.items.filter((it) => !haveItems.has(it.title));
  if (newItems.length) {
    await supabase.from("milestones").insert(
      newItems.map((it, i) => ({
        owner_user_id: user.id,
        title: it.title,
        due_date: it.due,
        period: it.period,
        position: i,
      })),
    );
  }

  // Weekly checklist.
  const { data: existingChecks } = await supabase
    .from("weekly_checks")
    .select("title")
    .eq("owner_user_id", user.id)
    .eq("archived", false);
  const haveChecks = new Set((existingChecks ?? []).map((c) => c.title));
  const newChecks = plan.weeklyChecks.filter((t) => !haveChecks.has(t));
  if (newChecks.length) {
    await supabase
      .from("weekly_checks")
      .insert(newChecks.map((title, i) => ({ owner_user_id: user.id, title, position: (existingChecks?.length ?? 0) + i })));
  }

  // Weekly rhythm.
  if (plan.rhythm) {
    await supabase
      .from("weekly_rhythm")
      .upsert(plan.rhythm.map((p, weekday) => ({ user_id: user.id, weekday, plan: p })));
  }

  await supabase
    .from("profiles")
    .update({ plan_title: plan.planTitle, focus_note: plan.focusNote ?? "", quarter_themes: plan.quarterThemes })
    .eq("id", user.id);

  refresh();
  redirect("/plan");
}

/** Ticks or unticks a weekly check for this week. */
export async function toggleWeeklyCheck(f: FormData) {
  const { supabase, today } = await session();
  if (!hasBegun(today)) return;
  const checkId = text(f, "check_id");
  const week = weekStart(today);
  const { data: mark } = await supabase
    .from("weekly_check_marks")
    .select("check_id, created_at")
    .eq("check_id", checkId)
    .eq("week_start", week)
    .maybeSingle();
  // A tick from before the first day shows as empty, so replace it with a real one.
  const old = mark && new Date(mark.created_at) < new Date(COUNT_FROM_TIME);
  if (mark) {
    await supabase.from("weekly_check_marks").delete().eq("check_id", checkId).eq("week_start", week);
  }
  if (!mark || old) {
    await supabase.from("weekly_check_marks").insert({ check_id: checkId, week_start: week });
  }
  refresh();
}

export async function addWeeklyCheck(_prev: FormState, f: FormData): Promise<FormState> {
  const { supabase, user } = await session();
  const title = text(f, "title");
  if (!title) return { error: "Write the check first." };
  const { error } = await supabase
    .from("weekly_checks")
    .insert({ owner_user_id: user.id, title, position: 99 });
  if (error) return { error: error.message };
  refresh();
  return { ok: "Added" };
}

export async function removeWeeklyCheck(f: FormData) {
  const { supabase } = await session();
  // Archive instead of delete, so past weeks keep their history.
  await supabase.from("weekly_checks").update({ archived: true }).eq("id", text(f, "check_id"));
  refresh();
}

export async function saveRhythm(_prev: FormState, f: FormData): Promise<FormState> {
  const { supabase, user } = await session();
  const rows = Array.from({ length: 7 }, (_, weekday) => ({
    user_id: user.id,
    weekday,
    plan: text(f, `day_${weekday}`),
  }));
  const { error } = await supabase.from("weekly_rhythm").upsert(rows);
  if (error) return { error: error.message };
  await supabase
    .from("profiles")
    .update({ focus_note: text(f, "focus_note"), plan_title: text(f, "plan_title") })
    .eq("id", user.id);
  refresh();
  return { ok: "Saved" };
}

/** Adds a roadmap item, linked to a goal or just to me. */
export async function addRoadmapItem(_prev: FormState, f: FormData): Promise<FormState> {
  const { supabase, user } = await session();
  const title = text(f, "title");
  const due = text(f, "due_date");
  const goalId = text(f, "goal_id");
  if (!title || !due) return { error: "Add a title and a date." };
  const { error } = await supabase.from("milestones").insert({
    goal_id: goalId || null,
    owner_user_id: goalId ? null : user.id,
    title,
    due_date: due,
    period: text(f, "period") === "month" ? "month" : "quarter",
    position: 99,
  });
  if (error) return { error: error.message };
  refresh();
  return { ok: "Added" };
}

export async function deleteMilestone(f: FormData) {
  const { supabase } = await session();
  await supabase.from("milestones").delete().eq("id", text(f, "milestone_id"));
  refresh();
}
