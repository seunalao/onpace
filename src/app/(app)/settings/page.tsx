// Screen 9: Reminders, plus sharing and account settings.
import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { ActionForm } from "@/components/action-form";
import { Card, Field, PageHeader, Switch } from "@/components/ui";
import { loadApp } from "@/lib/data";
import { addWeeklyCheck, removeWeeklyCheck, saveReminders, saveRhythm, setSharing, updateName } from "../actions";
import FrequencyChips from "./frequency-chips";

type Settings = {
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

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function SettingsPage() {
  const data = await loadApp();
  const { data: row } = await data.supabase
    .from("notification_settings")
    .select("*")
    .eq("user_id", data.user.id)
    .maybeSingle<Settings>();
  const s: Settings = row ?? {
    email: data.profile.email,
    daily: true,
    weekly: true,
    monthly: false,
    quarterly: false,
    weekly_day: 0,
    include_steps: true,
    include_pace: true,
    include_alerts: true,
    include_group: true,
  };

  return (
    <div className="space-y-6 lg:max-w-xl">
      <PageHeader title="Reminders" sub="Choose how often Onpace emails you." />

      <ActionForm action={saveReminders} submit="Save" className="space-y-6">
        <Field label="Send to" name="email" type="email" defaultValue={s.email} required />

        <Card>
          <h2 className="text-lg font-bold">How often</h2>
          <FrequencyChips daily={s.daily} weekly={s.weekly} monthly={s.monthly} quarterly={s.quarterly} />
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div>
              <p className="text-sm font-semibold text-ink/70">Daily at</p>
              <p className="mt-2 rounded-2xl border border-ink/10 px-4 py-3.5 text-muted">About 6:00 am</p>
            </div>
            <label className="block">
              <span className="text-sm font-semibold text-ink/70">Weekly on</span>
              <select name="weekly_day" defaultValue={s.weekly_day} className="mt-2 block w-full rounded-2xl border border-ink/10 bg-white px-4 py-3.5">
                {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
              </select>
            </label>
          </div>
          <p className="mt-3 text-sm text-muted">
            You get at most one email a day. Weekly, monthly and quarterly summaries join that morning email.
          </p>
        </Card>

        <Card className="divide-y divide-ink/5">
          <h2 className="pb-2 text-lg font-bold">What to include</h2>
          <Switch name="include_steps" defaultChecked={s.include_steps} label="Today's tiny steps" hint="Daily email with your habits for the day" />
          <Switch name="include_pace" defaultChecked={s.include_pace} label="Am I on pace?" hint="Weekly: where you should be by now and the new target" />
          <Switch name="include_alerts" defaultChecked={s.include_alerts} label="Never miss twice alert" hint="Email me if I miss the same habit twice" />
          <Switch name="include_group" defaultChecked={s.include_group} label="Group updates" hint="Cheers, nudges and how the group is doing" />
        </Card>
      </ActionForm>

      <Card>
        <h2 className="text-lg font-bold">Weekly checklist</h2>
        <p className="mt-1 text-sm text-muted">Your Sunday review. It shows on your dashboard and starts empty every Monday.</p>
        <ul className="mt-3 divide-y divide-ink/5">
          {data.me.weeklyChecks.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-2">
              <span>{c.title}</span>
              <form action={removeWeeklyCheck}>
                <input type="hidden" name="check_id" value={c.id} />
                <button className="text-sm text-muted hover:text-offtrack" aria-label={`Remove ${c.title}`}>Remove</button>
              </form>
            </li>
          ))}
        </ul>
        <ActionForm action={addWeeklyCheck} submit="Add" className="mt-3 grid grid-cols-[1fr_auto] gap-2 [&>p]:col-span-2" buttonClass="rounded-2xl bg-primary px-4 py-3 font-bold text-white">
          <input name="title" placeholder="For example: Planned my priorities for the coming week" className="min-w-0 rounded-2xl border border-ink/10 px-4 py-3" />
        </ActionForm>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">My plan and weekly rhythm</h2>
        <p className="mt-1 text-sm text-muted">Today&apos;s line shows at the top of your dashboard and in your morning email.</p>
        <ActionForm action={saveRhythm} submit="Save rhythm" className="mt-3 space-y-3" buttonClass="rounded-2xl border border-ink/10 px-4 py-2.5 font-semibold">
          <Field label="My year in one line" name="plan_title" defaultValue={data.me.planTitle} />
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <Field key={d} label={DAYS[d]} name={`day_${d}`} defaultValue={data.me.rhythm[d]} />
          ))}
          <label className="block">
            <span className="text-sm font-semibold text-ink/70">When the week gets too full</span>
            <textarea name="focus_note" defaultValue={data.me.focusNote} rows={3} className="mt-2 block w-full rounded-2xl border border-ink/10 bg-white px-4 py-3" />
          </label>
        </ActionForm>
        <Link href="/plan" className="mt-4 inline-block font-semibold text-primary">Open my roadmap</Link>
      </Card>

      {data.myMembership && (
        <Card>
          <h2 className="text-lg font-bold">Sharing</h2>
          <form action={setSharing} className="mt-2 space-y-3">
            <Switch
              name="shares_goals"
              defaultChecked={data.myMembership.shares_goals}
              label={`Let ${data.group?.name ?? "my group"} see my goals`}
              hint="They can view your goals and progress, but never change them"
            />
            <button className="rounded-2xl border border-ink/10 px-4 py-2.5 font-semibold">Save sharing</button>
          </form>
        </Card>
      )}

      <Card>
        <h2 className="text-lg font-bold">Your account</h2>
        <ActionForm action={updateName} submit="Save name" className="mt-3 space-y-3" buttonClass="rounded-2xl border border-ink/10 px-4 py-2.5 font-semibold">
          <Field label="Your name" name="name" defaultValue={data.profile.name} required />
        </ActionForm>
        <div className="mt-5 flex items-center justify-between border-t border-ink/5 pt-4">
          <Link href="/group/setup" className="font-semibold text-primary">
            {data.group ? "Group settings" : "Create a group"}
          </Link>
          <form action={signOut}>
            <button className="font-semibold text-muted">Sign out</button>
          </form>
        </div>
      </Card>
    </div>
  );
}
