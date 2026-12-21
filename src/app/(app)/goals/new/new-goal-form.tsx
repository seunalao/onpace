"use client";
// The new goal form. The breakdown updates live as you type.
import Link from "next/link";
import { useActionState, useState } from "react";
import { createGoal, type FormState } from "../../actions";
import { evenPlan, habitTarget, type GoalType } from "@/lib/pace";
import { money } from "@/lib/format";
import { daysBetween } from "@/lib/dates";

const AREAS = ["Career", "Financial", "Spiritual", "Physical", "Family", "Personal growth", "Other"];
const TYPES: { id: GoalType; label: string; hint: string }[] = [
  { id: "amount", label: "Amount", hint: "Save ₦10,000,000" },
  { id: "count", label: "Count", hint: "Learn 40 AI topics, read 24 books" },
  { id: "habit", label: "Habit", hint: "Exercise 3 times a week" },
  { id: "milestones", label: "Milestones", hint: "Launch a product" },
];

const input =
  "mt-2 block w-full rounded-2xl border border-ink/10 bg-white px-4 py-3.5 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";
const labelCls = "text-sm font-semibold text-ink/70";

export default function NewGoalForm({
  defaultStart,
  defaultDeadline,
  groupId,
  groupName,
}: {
  defaultStart: string;
  defaultDeadline: string;
  groupId: string | null;
  groupName: string | null;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(createGoal, {});
  const [type, setType] = useState<GoalType>("amount");
  const [target, setTarget] = useState("");
  const [currency, setCurrency] = useState("₦");
  const [unit, setUnit] = useState("");
  const [start, setStart] = useState(defaultStart);
  const [deadline, setDeadline] = useState(defaultDeadline);
  const [frequency, setFrequency] = useState<"daily" | "weekly">("daily");
  const [times, setTimes] = useState(3);
  const [milestones, setMilestones] = useState([{ title: "", due_date: "" }]);

  const targetNum = Number(target.replace(/[^0-9.]/g, "")) || 0;
  const datesOk = start && deadline && deadline > start;
  const plan = datesOk ? evenPlan(targetNum, start, deadline) : null;
  const fmt = (n: number) =>
    type === "amount" ? money(currency, n) : (Math.round(n * 100) / 100).toLocaleString("en-GB");

  return (
    <form action={formAction} className="space-y-6 lg:max-w-xl">
      <div className="flex items-center justify-between">
        <p className="text-muted">New goal</p>
        <Link href="/me" className="font-semibold text-primary">Cancel</Link>
      </div>
      <h1 className="text-3xl font-bold tracking-tight">Break it down</h1>

      {/* 1. What and whose */}
      <section className="space-y-4">
        <label className="block">
          <span className={labelCls}>Goal</span>
          <input name="title" required placeholder="For example: Save for our home" className={input} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={labelCls}>Life area</span>
            <select name="area" defaultValue="Personal growth" className={input}>
              {AREAS.map((a) => <option key={a}>{a}</option>)}
            </select>
          </label>
          <label className="block">
            <span className={labelCls}>Whose goal</span>
            <select name="owner" defaultValue="me" className={input}>
              <option value="me">Mine</option>
              {groupName && <option value="group">{groupName} (shared)</option>}
            </select>
          </label>
        </div>
        {groupId && <input type="hidden" name="group_id" value={groupId} />}
      </section>

      {/* 2. Type chips */}
      <div className="flex flex-wrap gap-2">
        {TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setType(t.id)}
            aria-pressed={type === t.id}
            className={`rounded-full border-2 px-5 py-2.5 font-semibold transition ${type === t.id ? "border-primary bg-primary/10 text-primary" : "border-ink/10 bg-white text-ink/70"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="-mt-3 text-sm text-muted">Example: {TYPES.find((t) => t.id === type)?.hint}</p>
      <input type="hidden" name="type" value={type} />

      {/* 3. Target and dates */}
      {(type === "amount" || type === "count") && (
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <label className="block">
            <span className={labelCls}>Target</span>
            <input name="target_value" inputMode="decimal" required value={target} onChange={(e) => setTarget(e.target.value)} placeholder={type === "amount" ? "10,000,000" : "40"} className={input} />
          </label>
          {type === "amount" ? (
            <label className="block">
              <span className={labelCls}>Currency</span>
              <select name="currency" value={currency} onChange={(e) => setCurrency(e.target.value)} className={input}>
                {["₦", "$", "£", "€"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          ) : (
            <label className="block w-36">
              <span className={labelCls}>Unit</span>
              <input name="unit" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="topics" className={input} />
            </label>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className={labelCls}>Start</span>
          <input type="date" name="start_date" value={start} onChange={(e) => setStart(e.target.value)} className={input} />
        </label>
        <label className="block">
          <span className={labelCls}>By</span>
          <input type="date" name="deadline" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={input} />
        </label>
      </div>

      {type === "habit" && (
        <FrequencyPicker frequency={frequency} setFrequency={setFrequency} times={times} setTimes={setTimes} label="How often" />
      )}

      {type === "milestones" && (
        <section className="rounded-card bg-white p-5 shadow-card">
          <h2 className="font-bold">Milestones</h2>
          <div className="mt-3 space-y-3">
            {milestones.map((m, i) => (
              <div key={i} className="grid grid-cols-[1fr_auto] gap-2">
                <input
                  placeholder={`Milestone ${i + 1}`}
                  value={m.title}
                  onChange={(e) => setMilestones(milestones.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                  className="rounded-2xl border border-ink/10 px-4 py-3 outline-none focus:border-primary"
                />
                <input
                  type="date"
                  value={m.due_date}
                  onChange={(e) => setMilestones(milestones.map((x, j) => (j === i ? { ...x, due_date: e.target.value } : x)))}
                  className="w-40 rounded-2xl border border-ink/10 px-3 py-3 outline-none focus:border-primary"
                />
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setMilestones([...milestones, { title: "", due_date: "" }])} className="mt-3 font-semibold text-primary">
            + Add milestone
          </button>
          <input type="hidden" name="milestones" value={JSON.stringify(milestones)} />
        </section>
      )}

      {/* 4. The breakdown */}
      {plan && (type === "amount" || type === "count") && targetNum > 0 && (
        <section className="rounded-card bg-white p-5 shadow-card">
          <div className="flex items-baseline justify-between">
            <h2 className="font-bold">To get there, {type === "amount" ? "save" : "do"} about</h2>
            <span className="text-sm text-muted">{plan.totalWeeks} weeks</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              ["a day", plan.perDay],
              ["a week", plan.perWeek],
              ["a month", plan.perMonth],
            ].map(([label, value], i) => (
              <div key={label as string} className={`rounded-2xl px-2 py-3 text-center ${i === 1 ? "bg-primary text-white" : "bg-page"}`}>
                <p className={`text-sm ${i === 1 ? "text-white/80" : "text-muted"}`}>{label}</p>
                <p className="mt-1 text-lg font-bold">{fmt(value as number)}</p>
              </div>
            ))}
          </div>
          {type === "count" && plan.everyNDays >= 1 && (
            <p className="mt-3 text-sm text-muted">That is about 1 {unit || "item"} every {Math.round(plan.everyNDays)} days.</p>
          )}
          <p className="mt-3 text-sm text-muted">
            Onpace recalculates every week, so if you fall behind the target adjusts and tells you.
          </p>
        </section>
      )}
      {plan && type === "habit" && (
        <section className="rounded-card bg-white p-5 shadow-card">
          <h2 className="font-bold">
            That is {habitTarget(frequency, times, start, deadline)} {frequency === "daily" ? "days" : "sessions"} in total
          </h2>
          <p className="mt-1 text-sm text-muted">Over {daysBetween(start, deadline) + 1} days. Streaks show how many in a row.</p>
        </section>
      )}

      {/* 5. Make it a habit */}
      <section className="space-y-4 rounded-card bg-white p-5 shadow-card">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Make it a habit</p>
        <label className="block">
          <span className={labelCls}>Who are you becoming?</span>
          <input name="identity_statement" placeholder="I am someone who pays myself first" className={input} />
        </label>
        <label className="block">
          <span className={labelCls}>Your tiny step (shows in Today)</span>
          <input name="habit_title" required placeholder="Move savings to my savings account" className={input} />
        </label>
        {type !== "habit" ? (
          <FrequencyPicker frequency={frequency} setFrequency={setFrequency} times={times} setTimes={setTimes} label="How often is the tiny step" />
        ) : null}
        <label className="block">
          <span className={labelCls}>Habit stack: after I... I will...</span>
          <input name="habit_stack" placeholder="After I get paid, I move 25% to savings" className={input} />
        </label>
        <label className="block">
          <span className={labelCls}>2-minute version for busy days</span>
          <input name="two_minute_version" placeholder="Open my savings app and move ₦1,000" className={input} />
        </label>
      </section>
      <input type="hidden" name="habit_frequency" value={frequency} />
      <input type="hidden" name="habit_times" value={times} />

      {state.error && <p role="alert" className="rounded-2xl bg-offtrack/10 px-4 py-3 text-sm text-offtrack">{state.error}</p>}
      <button type="submit" disabled={pending} className="w-full rounded-2xl bg-primary px-4 py-4 text-lg font-bold text-white disabled:opacity-60">
        {pending ? "Saving..." : "Save goal"}
      </button>
    </form>
  );
}

function FrequencyPicker({
  frequency,
  setFrequency,
  times,
  setTimes,
  label,
}: {
  frequency: "daily" | "weekly";
  setFrequency: (f: "daily" | "weekly") => void;
  times: number;
  setTimes: (n: number) => void;
  label: string;
}) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setFrequency("daily")} className={`rounded-full border-2 px-4 py-2 font-semibold ${frequency === "daily" ? "border-primary bg-primary/10 text-primary" : "border-ink/10 bg-white"}`}>
          Every day
        </button>
        <button type="button" onClick={() => setFrequency("weekly")} className={`rounded-full border-2 px-4 py-2 font-semibold ${frequency === "weekly" ? "border-primary bg-primary/10 text-primary" : "border-ink/10 bg-white"}`}>
          Times a week
        </button>
        {frequency === "weekly" && (
          <select value={times} onChange={(e) => setTimes(Number(e.target.value))} className="rounded-2xl border border-ink/10 bg-white px-3 py-2">
            {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} times a week</option>)}
          </select>
        )}
      </div>
    </div>
  );
}
