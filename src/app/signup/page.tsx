// Screen 1: Sign up.
"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signUp, type AuthState } from "@/app/auth/actions";
import { CheckInbox, Field, FormError, Logo, PrimaryButton } from "@/components/ui";

export default function SignUpPage() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(signUp, {});
  const [mode, setMode] = useState<"individual" | "group">("group");

  return (
    <main className="mx-auto w-full max-w-md px-6 py-10">
      <Logo />

      <h1 className="mt-10 text-4xl font-bold leading-tight tracking-tight">
        Big goals.
        <br />
        Tiny steps. Together.
      </h1>
      <p className="mt-3 text-lg text-muted">
        Set your goals for the year and Onpace breaks them into weekly and daily
        steps, then nudges you by email.
      </p>

      {state.sentTo ? (
        <div className="mt-8 space-y-4">
          <CheckInbox email={state.sentTo} />
          <p className="text-center text-sm text-muted">
            Open the link on this device to finish creating your account.
          </p>
        </div>
      ) : (
        <form
          action={(data) => {
            // Your time zone, so "today" means today where you live.
            data.set("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Lagos");
            formAction(data);
          }}
          className="mt-8 space-y-5"
        >
          <Field label="Your name" name="name" autoComplete="given-name" defaultValue={state.name} required />
          <Field label="Email" name="email" type="email" autoComplete="email" inputMode="email" defaultValue={state.email} required />

          <fieldset>
            <legend className="text-sm font-semibold text-ink/70">How will you use Onpace?</legend>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <ModeCard
                selected={mode === "individual"}
                onSelect={() => setMode("individual")}
                title="Individual"
                hint="Just my own goals"
                badge={<span className="flex h-8 w-8 items-center justify-center rounded-full bg-done text-sm font-bold text-white">1</span>}
              />
              <ModeCard
                selected={mode === "group"}
                onSelect={() => setMode("group")}
                title="Group"
                hint="Family, partner or friends"
                badge={
                  <span className="flex">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">+</span>
                    <span className="-ml-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#E0609A] text-sm font-bold text-white">+</span>
                  </span>
                }
              />
            </div>
            <input type="hidden" name="usage_mode" value={mode} />
          </fieldset>

          <FormError message={state.error} />
          <PrimaryButton pending={pending}>Create my account</PrimaryButton>
          <p className="text-center text-sm text-muted">
            No password needed. We email you a secure sign-in link.
          </p>
        </form>
      )}

      <p className="mt-8 text-center">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary">
          Log in
        </Link>
      </p>
    </main>
  );
}

function ModeCard(props: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  hint: string;
  badge: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={props.onSelect}
      aria-pressed={props.selected}
      className={`rounded-card border-2 p-4 text-left transition ${
        props.selected ? "border-primary bg-primary/5" : "border-ink/10 bg-white"
      }`}
    >
      {props.badge}
      <p className="mt-3 font-bold">{props.title}</p>
      <p className="text-sm text-muted">{props.hint}</p>
    </button>
  );
}
