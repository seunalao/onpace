"use client";
// The square tick box used for habits, tasks, milestones and weekly checks.
// It flips the moment you tap it, while the change saves in the background.
// If saving fails, it goes back to how it was.
import { useFormStatus } from "react-dom";

export function TickButton({
  done,
  label,
  disabled,
  small = false,
}: {
  done: boolean;
  label: string;
  disabled?: boolean;
  small?: boolean;
}) {
  const { pending } = useFormStatus();
  const ticked = pending ? !done : done;
  return (
    <button
      disabled={disabled || pending}
      aria-label={ticked ? `Untick ${label}` : `Tick ${label}`}
      className={`flex shrink-0 touch-manipulation items-center justify-center border-2 transition ${small ? "h-8 w-8 rounded-lg" : "h-10 w-10 rounded-xl"} ${ticked ? "border-onpace bg-onpace text-white" : "border-ink/15 bg-white enabled:hover:border-primary"}`}
    >
      {ticked && (
        <svg viewBox="0 0 24 24" className={small ? "h-4 w-4" : "h-5 w-5"} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12l5 5L20 7" />
        </svg>
      )}
    </button>
  );
}
