// "Me" page. For now it only proves sign in works.
// Step 5 turns this into the full dashboard (screen 5).
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";
import { Logo } from "@/components/ui";

export default function MePage() {
  return (
    <main className="mx-auto w-full max-w-md px-6 py-10">
      <Logo />
      <Suspense fallback={<p className="mt-10 text-muted">Loading...</p>}>
        <Greeting />
      </Suspense>
    </main>
  );
}

async function Greeting() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Your row in the profiles table (created when you signed up).
  const { data: profile } = await supabase
    .from("profiles")
    .select("name, usage_mode, timezone")
    .eq("id", user.id)
    .single();

  const name = profile?.name ?? user.email;
  const today = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: profile?.timezone ?? "Africa/Lagos",
  }).format(new Date());

  return (
    <>
      <p className="mt-10 text-sm font-semibold uppercase tracking-wide text-primary">{today}</p>
      <h1 className="mt-1 text-4xl font-bold tracking-tight">Hi, {name}</h1>

      <section className="mt-8 rounded-card bg-white p-5 shadow-card">
        <p className="font-semibold">You are signed in</p>
        <p className="mt-1 text-sm text-muted">
          Signed in as {user.email}. You chose{" "}
          {profile?.usage_mode === "group" ? "Group" : "Individual"}. Your goals and
          dashboard arrive in the next build steps.
        </p>
      </section>

      <form action={signOut} className="mt-6">
        <button className="w-full rounded-2xl border border-ink/10 bg-white px-4 py-3.5 font-semibold">
          Sign out
        </button>
      </form>
    </>
  );
}
