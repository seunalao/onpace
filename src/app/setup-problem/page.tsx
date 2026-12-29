// Shown when someone is signed in but the app cannot load their profile,
// usually because a database setup step was missed. It explains the
// problem instead of bouncing between pages.
import { Suspense } from "react";
import { signOut } from "@/app/auth/actions";
import { Card, Logo } from "@/components/ui";
import Reason from "./reason";

export default function SetupProblemPage() {
  return (
    <main className="mx-auto w-full max-w-md space-y-6 px-6 py-10">
      <Logo />
      <h1 className="text-3xl font-bold tracking-tight">Almost there</h1>
      <Card>
        <p className="font-semibold">You are signed in, but the app could not load your account.</p>
        <Suspense>
          <Reason />
        </Suspense>
        <p className="mt-3 text-sm text-muted">
          This usually means one of the SQL files in the <code>supabase</code> folder has not been run yet.
          Run any that are missing in Supabase, SQL Editor, in order, then reload this page.
        </p>
      </Card>
      <div className="flex gap-3">
        <a href="/me" className="flex-1 rounded-2xl bg-primary px-4 py-3.5 text-center font-bold text-white">
          Try again
        </a>
        <form action={signOut} className="flex-1">
          <button className="w-full rounded-2xl border border-ink/10 bg-white px-4 py-3.5 font-semibold">Sign out</button>
        </form>
      </div>
    </main>
  );
}
