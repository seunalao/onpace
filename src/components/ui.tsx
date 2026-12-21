// Small building blocks shared by several screens.
import type { ReactNode } from "react";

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
