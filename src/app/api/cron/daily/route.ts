// The daily job. Vercel calls this address once a day (see vercel.json).
// For each person it works out which emails are due today and sends
// ONE combined email, so nobody gets more than one email a day.
// It also keeps the free Supabase project awake. Emails go out through Gmail.
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadAll } from "@/lib/load-all";
import { COUNT_FROM, COUNT_FROM_TIME, addDays, formatDate, hasBegun, todayIn, weekStart, weekday } from "@/lib/dates";
import { emailConfigured, emailLayout, esc, sendEmail } from "@/lib/email";
import { amount, money, paceLine, percent, progressLine, streakText } from "@/lib/format";
import { STATUS_LABEL, fromFirstDay, goalStats, summarize, type CheckIn, type Goal, type Milestone } from "@/lib/pace";

// Allow up to a minute for sending.
export const maxDuration = 60;

type Settings = {
  user_id: string;
  email: string;
  daily: boolean;
  weekly: boolean;
  monthly: boolean;
  quarterly: boolean;
  weekly_day: number;
  include_steps: boolean;
  include_pace: boolean;
  include_alerts: boolean;
  include_group: boolean;
};

const STATUS_COLOR = { upcoming: "#6B7280", onpace: "#22A06B", behind: "#F59E0B", offtrack: "#E5484D", done: "#A0A8B8" };

export async function GET(request: NextRequest) {
  // Only Vercel (which knows CRON_SECRET) may run this.
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }

  const db = createAdminClient();
  const [profiles, settings, members, groups, goals, checkIns, milestones, cheers, checks, marks, rhythm] = await Promise.all([
    db.from("profiles").select("id, name, email, timezone"),
    db.from("notification_settings").select("*"),
    db.from("group_members").select("group_id, user_id, status, shares_goals"),
    db.from("groups").select("id, name, members_can_view"),
    db.from("goals").select("*").eq("archived", false),
    loadAll((from, to) => db.from("check_ins").select("*", { count: "exact" }).order("id").range(from, to)),
    loadAll((from, to) => db.from("milestones").select("*", { count: "exact" }).order("id").range(from, to)),
    db.from("cheers").select("from_user_id, to_user_id, kind, created_at").gte("created_at", new Date(Date.now() - 7 * 86_400_000).toISOString()),
    db.from("weekly_checks").select("id, owner_user_id, title").eq("archived", false).order("position"),
    db.from("weekly_check_marks").select("check_id, week_start").gte("created_at", COUNT_FROM_TIME).gte("week_start", new Date(Date.now() - 14 * 86_400_000).toISOString().slice(0, 10)),
    db.from("weekly_rhythm").select("user_id, weekday, plan"),
  ]);
  const err = [profiles, settings, members, groups, goals, checkIns, milestones, cheers, checks, marks, rhythm].find((r) => r.error)?.error;
  if (err) return NextResponse.json({ error: err.message }, { status: 500 });

  if (!emailConfigured()) {
    return NextResponse.json({ ok: true, note: "GMAIL_USER and GMAIL_APP_PASSWORD are not set, so no emails were sent." });
  }

  const appUrl = process.env.APP_URL || `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  const allGoals = ((goals.data ?? []) as Goal[]).map(fromFirstDay);
  const allCheckIns = (checkIns.data ?? []) as CheckIn[];
  const allMilestones = (milestones.data ?? []) as Milestone[];
  const nameOf = (id: string) => profiles.data?.find((p) => p.id === id)?.name ?? "Someone";
  const result = { sent: 0, skipped: 0, failed: [] as string[] };

  for (const person of profiles.data ?? []) {
    const s = (settings.data ?? []).find((x) => x.user_id === person.id) as Settings | undefined;
    if (!s) { result.skipped++; continue; }
    const today = todayIn(person.timezone || "Africa/Lagos");

    // Already sent today? Then stop (this makes the job safe to re-run).
    const { data: already } = await db
      .from("email_log").select("id").eq("user_id", person.id).eq("kind", "daily").eq("sent_on", today).maybeSingle();
    if (already) { result.skipped++; continue; }

    const membership = (members.data ?? []).find((m) => m.user_id === person.id && m.status === "joined");
    const group = membership ? (groups.data ?? []).find((g) => g.id === membership.group_id) : null;
    const stats = (g: Goal) => ({ ...g, stats: goalStats(g, allCheckIns, allMilestones, today) });
    const myGoals = allGoals
      .filter((g) => g.owner_user_id === person.id || (g.owner_user_id === null && group && g.group_id === group.id))
      .map(stats)
      // Goals that have not started yet stay out of the email.
      .filter((g) => g.stats.status !== "upcoming");
    // Before the first day, only cheers and nudges are emailed.
    const begun = hasBegun(today);
    // Reviews look back, so the first one comes after the first day.
    const canReview = today > COUNT_FROM;

    const md = today.slice(5);
    const isWeekly = canReview && s.weekly && weekday(today) === s.weekly_day;
    const isMonthly = canReview && s.monthly && today.endsWith("-01");
    const isQuarterly = canReview && s.quarterly && ["01-01", "04-01", "07-01", "10-01"].includes(md);
    const sections: string[] = [];
    const textParts: string[] = [];
    const h2 = (t: string) => `<h2 style="font-size:16px;margin:20px 0 8px">${esc(t)}</h2>`;
    const pill = (st: keyof typeof STATUS_COLOR) =>
      `<span style="background:${STATUS_COLOR[st]};color:#fff;border-radius:99px;padding:2px 8px;font-size:12px;font-weight:600">${STATUS_LABEL[st]}</span>`;

    // Today's line from the weekly rhythm.
    const todaysRhythm = (rhythm.data ?? []).find((r) => r.user_id === person.id && r.weekday === weekday(today))?.plan;
    if (begun && s.daily && s.include_steps && todaysRhythm) {
      sections.push(`<p style="background:#EEEEFB;border-radius:12px;padding:10px 12px"><b>Today:</b> ${esc(todaysRhythm)}</p>`);
      textParts.push(`Today: ${todaysRhythm}`);
    }

    // Sunday: the weekly checklist review.
    const myChecks = (checks.data ?? []).filter((c) => c.owner_user_id === person.id);
    if (begun && s.include_steps && weekday(today) === 0 && myChecks.length) {
      const week = weekStart(today);
      const ticked = new Set((marks.data ?? []).filter((m) => m.week_start === week).map((m) => m.check_id));
      const done = myChecks.filter((c) => ticked.has(c.id)).length;
      sections.push(h2(`Sunday review: ${done} of ${myChecks.length}`) + "<ul style='padding-left:18px'>" +
        myChecks.map((c) => `<li style="${ticked.has(c.id) ? "color:#A0A8B8;text-decoration:line-through" : ""}">${esc(c.title)}</li>`).join("") + "</ul>");
      textParts.push(`Sunday review: ${done} of ${myChecks.length} done`);
    }

    // Daily: today's checklist with cues, 2-minute versions and streaks.
    if (s.daily && s.include_steps) {
      const due = myGoals.filter((g) => g.habit_title && g.stats.habit.dueToday && !g.stats.habit.doneToday && today >= g.start_date && today <= g.deadline);
      if (due.length) {
        sections.push(h2(`Today's tiny steps`) + "<ul style='padding-left:18px'>" + due.map((g) =>
          `<li style="margin-bottom:10px"><b>${esc(g.habit_title)}</b>${g.stats.habit.streak ? ` &nbsp;🔥 ${esc(streakText(g.stats))}` : ""}` +
          (g.habit_stack ? `<br><span style="color:#6B7280">${esc(g.habit_stack)}</span>` : "") +
          (g.two_minute_version ? `<br><span style="color:#6B7280">Busy? ${esc(g.two_minute_version)}</span>` : "") + "</li>").join("") + "</ul>");
        textParts.push("Today's tiny steps:\n" + due.map((g) => `- ${g.habit_title}`).join("\n"));
      }
    }

    // Alerts: never miss twice, milestones due tomorrow.
    if (s.include_alerts) {
      const missed = myGoals.filter((g) => g.stats.habit.missedTwice);
      const tomorrow = addDays(today, 1);
      const dueTomorrow = myGoals.flatMap((g) => g.stats.milestones.filter((m) => !m.done_at && m.due_date === tomorrow).map((m) => ({ g, m })));
      if (missed.length || dueTomorrow.length) {
        sections.push(h2("Heads up") + missed.map((g) =>
          `<p style="background:#FFF7E6;border-radius:12px;padding:10px 12px;color:#9A4A00"><b>Never miss twice:</b> you missed ${esc(g.habit_title || g.title)} twice in a row. ${g.two_minute_version ? `Just do the 2-minute version today: ${esc(g.two_minute_version)}.` : ""}</p>`).join("") +
          dueTomorrow.map(({ g, m }) => `<p><b>Due tomorrow:</b> ${esc(m.title)} (${esc(g.title)})</p>`).join(""));
        textParts.push("Heads up: " + [...missed.map((g) => `missed ${g.habit_title} twice`), ...dueTomorrow.map(({ m }) => `${m.title} due tomorrow`)].join("; "));
      }
    }

    // Cheers and nudges received since yesterday.
    const recentCheers = (cheers.data ?? []).filter((c) => c.to_user_id === person.id && c.created_at >= new Date(Date.now() - 86_400_000).toISOString());
    if ((s.include_group || s.include_alerts) && recentCheers.length) {
      sections.push(h2("From your group") + recentCheers.map((c) => `<p>${c.kind === "cheer" ? "🎉" : "👋"} ${esc(nameOf(c.from_user_id))} sent you a ${c.kind}.</p>`).join(""));
      textParts.push(recentCheers.map((c) => `${nameOf(c.from_user_id)} sent you a ${c.kind}`).join("\n"));
    }

    // Weekly: am I on pace?
    if (isWeekly && s.include_pace && myGoals.length) {
      const rows = myGoals.map((g) => {
        const st = g.stats;
        const should = g.type === "milestones" || g.type === "habit" ? `${Math.round(st.expectedNow)}` : amount(g, st.expectedNow);
        const newWeekly = g.type === "amount" ? money(g.unit, st.catchUpWeekly) : g.type === "count" ? `${Math.round(st.catchUpWeekly * 10) / 10} ${g.unit}` : "";
        return `<tr><td style="padding:8px 0;border-top:1px solid #EEF0F5"><b>${esc(g.title)}</b> ${pill(st.status)}<br>` +
          `<span style="color:#6B7280">Should be at ${esc(should)}. You are at ${esc(progressLine(g, st))}.${newWeekly && st.status !== "done" ? ` New weekly target: ${esc(newWeekly)}.` : ""}</span></td></tr>`;
      }).join("");
      const lastWeekCheers = (cheers.data ?? []).filter((c) => c.to_user_id === person.id).length;
      const missedDays = myGoals.filter((g) => g.habit_frequency === "daily" && g.habit_title).reduce((n, g) => {
        let miss = 0;
        for (let i = 1; i <= 7; i++) { const d = addDays(today, -i); if (d >= g.start_date && !g.stats.habitDates.has(d)) miss++; }
        return n + miss;
      }, 0);
      sections.push(h2("Am I on pace?") + `<table style="width:100%;border-collapse:collapse">${rows}</table>` +
        `<p style="color:#6B7280">Last week: ${missedDays} missed habit day${missedDays === 1 ? "" : "s"}, ${lastWeekCheers} cheer${lastWeekCheers === 1 ? "" : "s"} received.</p>`);
      textParts.push("Am I on pace?\n" + myGoals.map((g) => `- ${g.title}: ${STATUS_LABEL[g.stats.status]}, ${paceLine(g, g.stats)}`).join("\n"));
    }

    // Monthly or quarterly: summary per goal and per group member, plus a reflection prompt.
    if (isMonthly || isQuarterly) {
      const label = isQuarterly ? "quarter" : "month";
      let html = h2(`Your ${label} in review`) + myGoals.map((g) => `<p><b>${esc(g.title)}</b>: ${percent(g.stats.progress)} ${pill(g.stats.status)}</p>`).join("");
      if (s.include_group && group) {
        const others = (members.data ?? []).filter((m) => m.group_id === group.id && m.status === "joined" && m.user_id && m.user_id !== person.id && group.members_can_view && m.shares_goals);
        html += others.map((m) => {
          const sum = summarize(allGoals.filter((g) => g.owner_user_id === m.user_id).map((g) => goalStats(g, allCheckIns, allMilestones, today)));
          return `<p>${esc(nameOf(m.user_id!))}: ${percent(sum.progress)} across ${sum.goals} goals ${pill(sum.status)}</p>`;
        }).join("");
      }
      html += `<p style="background:#F4F5FA;border-radius:12px;padding:10px 12px"><b>Reflect:</b> Which habit moved you most this ${label}?</p>`;
      sections.push(html);
      textParts.push(`Your ${label} in review. Which habit moved you most this ${label}?`);
    }

    if (!sections.length) { result.skipped++; continue; }

    const dayName = formatDate(today, { weekday: "long", day: "numeric", month: "long" });
    const subject = isWeekly ? `Your week on Onpace, ${dayName}` : `Your tiny steps for ${dayName}`;
    try {
      await sendEmail(
        s.email,
        subject,
        emailLayout(`Good morning, ${person.name || "there"}`, sections.join(""), appUrl),
        textParts.join("\n\n") + `\n\nOpen Onpace: ${appUrl}`,
      );
      await db.from("email_log").insert({ user_id: person.id, kind: "daily", sent_on: today });
      result.sent++;
    } catch (e) {
      result.failed.push(`${person.id}: ${(e as Error).message}`);
    }
  }

  return NextResponse.json(result);
}
