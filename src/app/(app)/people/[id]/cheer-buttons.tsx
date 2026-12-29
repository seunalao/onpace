"use client";
import { useActionState } from "react";
import { sendCheer, type FormState } from "../../actions";

export default function CheerButtons({ toUserId }: { toUserId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendCheer, {});
  return (
    <form action={action} className="mt-5">
      <input type="hidden" name="to_user_id" value={toUserId} />
      <div className="grid grid-cols-2 gap-3">
        <button name="kind" value="cheer" disabled={pending} className="rounded-2xl bg-primary px-4 py-3.5 font-bold text-white disabled:opacity-60">
          Send a cheer
        </button>
        <button name="kind" value="nudge" disabled={pending} className="rounded-2xl border border-ink/10 bg-white px-4 py-3.5 font-bold disabled:opacity-60">
          Send a nudge
        </button>
      </div>
      {state.ok && <p role="status" className="mt-3 text-center font-semibold text-onpace">{state.ok} They will see it in Alerts and in their next email.</p>}
      {state.error && <p role="alert" className="mt-3 text-center text-sm text-offtrack">{state.error}</p>}
    </form>
  );
}
