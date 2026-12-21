// Small building blocks shared by several screens.
import type { ReactNode } from "react";
import type { Status } from "@/lib/pace";
import { STATUS_LABEL } from "@/lib/pace";

// The Onpace logo: an indigo tile with an upward trend arrow, plus the name.
export function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-[#8B7CF6] text-white">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 17l6-6 4 4 8-8" />
          <path d="M15 7h6v6" />
        </svg>
      </div>
      <span className="text-xl font-bold tracking-tight">Onpace</span>
    </div>
  );
}

// A labelled text box.
export function Field({
  label,
  ...input
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-ink/70">{label}</span>
      <input
        {...input}
        className="mt-2 block w-full rounded-2xl border border-ink/10 bg-white px-4 py-3.5 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
    </label>
  );
}

// The big indigo button.
export function PrimaryButton({
  children,
  pending,
}: {
  children: ReactNode;
  pending?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-2xl bg-primary px-4 py-4 text-base font-bold text-white transition hover:brightness-110 disabled:opacity-60"
    >
      {pending ? "Sending..." : children}
    </button>
  );
}

// A red message for problems with the form.
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-2xl bg-offtrack/10 px-4 py-3 text-sm text-offtrack">
      {message}
    </p>
  );
}

// The "Check your inbox" card shown after a link is sent.
export function CheckInbox({ email }: { email: string }) {
  return (
    <div role="status" className="flex items-center gap-4 rounded-card border border-primary/20 bg-primary/5 p-4">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-primary">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </svg>
      </div>
      <div>
        <p className="font-semibold">Check your inbox</p>
        <p className="text-sm text-muted">
          We sent a link to {email}. It works once and expires in 1 hour.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shared pieces for the app screens
// ---------------------------------------------------------------------------


// Tailwind needs full class names written out, so we map each status here.
export const STATUS_BG: Record<Status, string> = {
  onpace: "bg-onpace",
  behind: "bg-behind",
  offtrack: "bg-offtrack",
  done: "bg-done",
};
export const STATUS_TEXT: Record<Status, string> = {
  onpace: "text-onpace",
  behind: "text-behind",
  offtrack: "text-offtrack",
  done: "text-done",
};
export const STATUS_HEX: Record<Status, string> = {
  onpace: "#22A06B",
  behind: "#F59E0B",
  offtrack: "#E5484D",
  done: "#A0A8B8",
};

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-card bg-white p-5 shadow-card ${className}`}>{children}</section>;
}

export function StatusPill({ status }: { status: Status }) {
  return (
    <span className={`inline-block shrink-0 rounded-full px-3 py-1 text-sm font-semibold text-white ${STATUS_BG[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

/** A progress bar with a thin dark marker where you should be by now. */
export function PaceBar({ progress, expected, status }: { progress: number; expected: number; status: Status }) {
  const clampPct = (n: number) => `${Math.min(100, Math.max(0, n * 100))}%`;
  return (
    <div className="relative h-2.5 rounded-full bg-page">
      <div className={`h-2.5 rounded-full ${STATUS_BG[status]}`} style={{ width: clampPct(progress) }} />
      <div
        className="absolute -top-1.5 h-5.5 w-0.5 -translate-x-1/2 rounded bg-ink"
        style={{ left: clampPct(expected) }}
        aria-label="Where you should be by now"
      />
    </div>
  );
}

/** A circle that fills up. value is 0 to 1. */
export function Ring({
  value,
  color = "#5B5BD6",
  size = 96,
  stroke = 9,
  label,
}: {
  value: number;
  color?: string;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.min(1, Math.max(0, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEF0F5" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * v} ${c}`}
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-bold"
        style={{ fontSize: size / 4.5 }}
      >
        {label ?? `${Math.round(v * 100)}%`}
      </span>
    </div>
  );
}

const AVATAR_COLORS = ["bg-primary", "bg-[#E0609A]", "bg-[#0EA5E9]", "bg-[#22A06B]", "bg-[#F59E0B]", "bg-[#8B5CF6]", "bg-[#14B8A6]", "bg-[#E5484D]"];

export function Avatar({ name, index = 0, size = "h-10 w-10 text-base" }: { name: string; index?: number; size?: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white ${size} ${AVATAR_COLORS[index % AVATAR_COLORS.length]}`}>
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

/** An on/off switch that works inside a normal form (it is a checkbox). */
export function Switch({
  name,
  defaultChecked,
  label,
  hint,
}: {
  name: string;
  defaultChecked?: boolean;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
      <span>
        <span className="block font-semibold">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative h-8 w-14 shrink-0 rounded-full bg-ink/15 transition peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 after:absolute after:left-1 after:top-1 after:h-6 after:w-6 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-6" />
    </label>
  );
}

export function PageHeader({ kicker, title, right, sub }: { kicker?: string; title: string; right?: ReactNode; sub?: ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        {kicker && <p className="text-sm font-semibold uppercase tracking-wide text-primary">{kicker}</p>}
        <h1 className="mt-1 text-3xl font-bold tracking-tight lg:text-4xl">{title}</h1>
        {sub && <p className="mt-2 text-muted">{sub}</p>}
      </div>
      {right}
    </header>
  );
}
