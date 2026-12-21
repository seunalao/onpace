"use client";
// A form that runs a server action and shows "Saved" or an error under it.
import { useActionState, type ReactNode } from "react";
import type { FormState } from "@/app/(app)/actions";

export function ActionForm({
  action,
  children,
  submit,
  className = "space-y-4",
  buttonClass = "w-full rounded-2xl bg-primary px-4 py-3.5 font-bold text-white disabled:opacity-60",
}: {
  action: (prev: FormState, data: FormData) => Promise<FormState>;
  children: ReactNode;
  submit: string;
  className?: string;
  buttonClass?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      {children}
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Saving..." : submit}
      </button>
      {state.error && <p role="alert" className="text-sm text-offtrack">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-onpace">{state.ok}</p>}
    </form>
  );
}
