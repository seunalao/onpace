"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { logIn, type AuthState } from "@/app/auth/actions";
import { CheckInbox, Field, FormError, PrimaryButton } from "@/components/ui";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(logIn, {});
  // Lets "Try again" bring the form back after a link was sent.
  const [retry, setRetry] = useState(0);
  const expired = useSearchParams().get("expired") === "1";
  const sent = state.sentTo && retry === 0;

  return (
    <div className="mt-8 space-y-5">
      {expired && !state.sentTo && (
        <FormError message="That sign-in link has expired or was already used. Ask for a new one below." />
      )}

      <form
        action={(data) => {
          setRetry(0);
          formAction(data);
        }}
        className="space-y-5"
      >
        <Field label="Email" name="email" type="email" autoComplete="email" inputMode="email" defaultValue={state.email ?? state.sentTo} required />
        <FormError message={state.error} />
        <PrimaryButton pending={pending}>Email me a sign-in link</PrimaryButton>
      </form>

      {sent && <CheckInbox email={state.sentTo!} />}

      <div className="space-y-2 pt-2 text-center">
        {sent && (
          <p className="text-muted">
            Wrong email?{" "}
            <button type="button" onClick={() => setRetry((n) => n + 1)} className="font-semibold text-primary">
              Try again
            </button>
          </p>
        )}
        <p>
          New here?{" "}
          <Link href="/signup" className="font-semibold text-primary">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
