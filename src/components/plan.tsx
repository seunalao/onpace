// Pieces for yearly plans: the weekly checklist, today's rhythm,
// and the roadmap by quarter and month.
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Card } from "@/components/ui";
import type { AppData, Person } from "@/lib/data";
import { addDays, formatDate, weekStart, weekday } from "@/lib/dates";
import { amount } from "@/lib/format";
import {
  addRoadmapItem,
  deleteMilestone,
  toggleMilestone,
  toggleWeeklyCheck,
} from "@/app/(app)/actions";

function Tick({ done, label, disabled }: { done: boolean; label: string; disabled?: boolean }) {
  return (
    <button
      disabled={disabled}
      aria-label={done ? `Untick ${label}` : `Tick ${label}`}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 transition ${done ? "border-onpace bg-onpace text-white" : "border-ink/15 bg-white enabled:hover:border-primary"}`}
    >
      {done && (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12l5 5L20 7" />
        </svg>
      )}
    </button>
  );
}

/** The Sunday review: a checklist that starts empty every Monday. */
export function WeeklyChecklist({ person, today, editable }: { person: Person; today: string; editable: boolean }) {
  if (!person.weeklyChecks.length) return null;
  const done = person.weeklyChecks.filter((c) => person.doneThisWeek.has(c.id)).length;
  const total = person.weeklyChecks.length;
  const sunday = addDays(weekStart(today), 6);
  return (
    <Card>
      <div className="flex items-baseline justify-between">
        <h2 className="text-xl font-bold">This week</h2>
        <span className={`font-semibold ${done === total ? "text-onpace" : "text-muted"}`}>{done} of {total}</span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-page">
        <div className="h-2 rounded-full bg-primary transition-all" style={{ width: `${(done / total) * 100}%` }} />
      </div>
      <ul className="mt-3 space-y-0.5">
        {person.weeklyChecks.map((c) => {
          const ticked = person.doneThisWeek.has(c.id);
          return (
            <li key={c.id}>
              <form action={toggleWeeklyCheck} className="flex items-center gap-3 py-1.5">
                <input type="hidden" name="check_id" value={c.id} />
                <Tick done={ticked} label={c.title} disabled={!editable} />
                <span className={ticked ? "text-ink/40 line-through" : ""}>{c.title}</span>
              </form>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-muted">
        {weekday(today) === 0 ? "It is Sunday: review your week." : `Review on Sunday ${formatDate(sunday)}.`} A new week starts empty on Monday.
        {person.fullWeeks > 0 && ` ${person.fullWeeks} full week${person.fullWeeks === 1 ? "" : "s"} in a row.`}
      </p>
    </Card>
  );
}

/** "Today: AI study, 12 to 2 pm..." plus the "too full" priorities. */
export function TodayRhythm({ person, today }: { person: Person; today: string }) {
  const plan = person.rhythm[weekday(today)];
  if (!plan && !person.focusNote) return null;
  return (
    <Card className="bg-primary/5 shadow-none">
      {plan && (
        <>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">
            {formatDate(today, { weekday: "long" })} rhythm
          </p>
          <p className="mt-1 font-semibold">{plan}</p>
        </>
      )}
      {person.focusNote && (
        <details className="mt-2 text-sm text-muted">
          <summary className="cursor-pointer font-semibold text-ink/70">When the week gets too full</summary>
          <p className="mt-1">{person.focusNote}</p>
        </details>
      )}
    </Card>
  );
}

const QUARTERS = [
  { n: 1, months: "January to March", end: "03-31" },
  { n: 2, months: "April to June", end: "06-30" },
  { n: 3, months: "July to September", end: "09-30" },
  { n: 4, months: "October to December", end: "12-31" },
];

function quarterOf(date: string) {
  return Math.floor((Number(date.slice(5, 7)) - 1) / 3) + 1;
}

/** A small card on the dashboard: this quarter's roadmap progress. */
export function RoadmapTeaser({ person, today, href }: { person: Person; today: string; href: string }) {
  if (!person.roadmap.length) return null;
  const year = person.roadmap[0].due_date.slice(0, 4);
  const qn = today.slice(0, 4) === year ? quarterOf(today) : 1;
  const items = person.roadmap.filter((m) => quarterOf(m.due_date) === qn && m.due_date.startsWith(year));
  const done = items.filter((m) => isDone(m)).length;
  const theme = person.quarterThemes[qn - 1];
  return (
    <Link href={href} className="block">
      <Card className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">{year} roadmap</p>
          <p className="mt-1 font-bold">Q{qn}{theme ? `: ${theme}` : ""}</p>
          <p className="text-sm text-muted">{done} of {items.length} done</p>
        </div>
        <span className="font-semibold text-primary">View</span>
      </Card>
    </Link>
  );
}

type Item = Person["roadmap"][number];

/** A checkpoint is reached when the goal's total passes its number. */
function isDone(m: Item) {
  if (m.target_value !== null && m.goal) return m.goal.stats.actual >= Number(m.target_value);
  return Boolean(m.done_at);
}

function ItemRow({ m, today, editable }: { m: Item; today: string; editable: boolean }) {
  const done = isDone(m);
  const checkpoint = m.target_value !== null && m.goal;
  const late = !done && m.due_date < today;
  return (
    <li className="flex items-start gap-3 py-2">
      {checkpoint ? (
        <span title="Checkpoint: fills in by itself from your logged progress" className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${done ? "bg-onpace text-white" : "bg-page text-muted"}`}>
          {done ? "✓" : "◎"}
        </span>
      ) : (
        <form action={toggleMilestone}>
          <input type="hidden" name="milestone_id" value={m.id} />
          <input type="hidden" name="done" value={m.done_at ? "1" : "0"} />
          <Tick done={done} label={m.title} disabled={!editable} />
        </form>
      )}
      <div className="min-w-0 flex-1">
        <p className={`${done ? "text-ink/40 line-through" : ""}`}>{m.title}</p>
        <p className={`text-sm ${late ? "text-offtrack" : "text-muted"}`}>
          {m.goal ? (
            <Link href={`/goals/${m.goal.id}`} className="hover:text-primary">{m.goal.title}</Link>
          ) : (
            "General"
          )}
          {checkpoint && ` · ${amount(m.goal!, Number(m.target_value))} by ${formatDate(m.due_date)}, now ${amount(m.goal!, m.goal!.stats.actual)}`}
          {!checkpoint && late && ` · was due ${formatDate(m.due_date)}`}
        </p>
      </div>
      {editable && !checkpoint && (
        <form action={deleteMilestone}>
          <input type="hidden" name="milestone_id" value={m.id} />
          <button className="text-sm text-muted hover:text-offtrack" aria-label={`Delete ${m.title}`}>✕</button>
        </form>
      )}
    </li>
  );
}

/** The full roadmap: month-by-month items, then the four quarters. */
export function Roadmap({ person, data, editable }: { person: Person; data: AppData; editable: boolean }) {
  const today = data.today;
  const year = person.roadmap[0]?.due_date.slice(0, 4) ?? today.slice(0, 4);
  const inYear = person.roadmap.filter((m) => m.due_date.startsWith(year));
  const monthItems = inYear.filter((m) => m.period === "month");
  const months = [...new Set(monthItems.map((m) => m.due_date.slice(0, 7)))].sort();
  const currentQ = today.startsWith(year) ? quarterOf(today) : 1;

  return (
    <div className="space-y-6">
      {months.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Month by month</h2>
          <div className="grid gap-4 lg:grid-cols-3">
            {months.map((mo) => {
              const items = monthItems.filter((m) => m.due_date.startsWith(mo));
              return (
                <Card key={mo}>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-lg font-bold">{formatDate(`${mo}-01`, { month: "long" })}</h3>
                    <span className="text-sm text-muted">{items.filter(isDone).length} of {items.length} done</span>
                  </div>
                  <ul className="mt-2 divide-y divide-ink/5">
                    {items.map((m) => <ItemRow key={m.id} m={m} today={today} editable={editable} />)}
                  </ul>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-2xl font-bold">Quarterly roadmap</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          {QUARTERS.map((qt) => {
            const items = inYear.filter((m) => m.period !== "month" && quarterOf(m.due_date) === qt.n);
            const theme = person.quarterThemes[qt.n - 1];
            return (
              <Card key={qt.n} className={qt.n === currentQ ? "ring-2 ring-primary/30" : ""}>
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">Q{qt.n}{theme ? `: ${theme}` : ""}</h3>
                    <p className="text-sm text-muted">{qt.months}</p>
                  </div>
                  <span className="shrink-0 text-sm text-muted">{items.filter(isDone).length} of {items.length} done</span>
                </div>
                {items.length === 0 && <p className="mt-3 text-sm text-muted">Nothing planned yet.</p>}
                <ul className="mt-2 divide-y divide-ink/5">
                  {items.map((m) => <ItemRow key={m.id} m={m} today={today} editable={editable} />)}
                </ul>
              </Card>
            );
          })}
        </div>
      </section>

      {editable && (
        <Card>
          <h2 className="text-lg font-bold">Add to the roadmap</h2>
          <ActionForm action={addRoadmapItem} submit="Add" className="mt-3 grid gap-3 sm:grid-cols-2" buttonClass="rounded-2xl bg-primary px-4 py-3 font-bold text-white sm:col-span-2">
            <input name="title" required placeholder="What needs to happen" className="rounded-2xl border border-ink/10 px-4 py-3 sm:col-span-2" />
            <input name="due_date" type="date" required defaultValue={`${year}-03-31`} className="rounded-2xl border border-ink/10 px-4 py-3" />
            <select name="period" className="rounded-2xl border border-ink/10 bg-white px-4 py-3">
              <option value="quarter">Quarterly roadmap</option>
              <option value="month">Month by month</option>
            </select>
            <select name="goal_id" className="rounded-2xl border border-ink/10 bg-white px-4 py-3 sm:col-span-2">
              <option value="">General (not one goal)</option>
              {person.goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </select>
          </ActionForm>
        </Card>
      )}
    </div>
  );
}
