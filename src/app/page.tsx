// The Onpace home page for build step 1.
// It is a simple placeholder that proves three things:
// the app runs, Tailwind and the design tokens work, and Vercel can deploy it.
// The real sign up and log in screens arrive in step 2.

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-12">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-xl font-bold text-white">
          O
        </div>
        <span className="text-2xl font-bold tracking-tight">Onpace</span>
      </div>

      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">
          Coming soon
        </p>
        <h1 className="mt-1 text-3xl font-bold leading-tight">
          Small steps, every week, all year.
        </h1>
        <p className="mt-3 text-muted">
          Set your goals for the year. Onpace breaks them into weekly targets and
          tiny daily habits, and shows you and your family if you are on pace.
        </p>
      </div>

      <section className="rounded-card bg-white p-5 shadow-card">
        <h2 className="font-semibold">Status colours</h2>
        <ul className="mt-3 flex flex-wrap gap-2 text-sm font-semibold text-white">
          <li className="rounded-full bg-onpace px-3 py-1">On pace</li>
          <li className="rounded-full bg-behind px-3 py-1">Behind</li>
          <li className="rounded-full bg-offtrack px-3 py-1">Off track</li>
          <li className="rounded-full bg-done px-3 py-1">Done</li>
        </ul>

        <div className="mt-5">
          <div className="relative h-2 rounded-full bg-page">
            <div className="h-2 w-[58%] rounded-full bg-onpace" />
            {/* The thin dark marker shows where you should be by now. */}
            <div className="absolute -top-1 left-[54%] h-4 w-0.5 rounded bg-ink" />
          </div>
          <p className="mt-2 text-sm text-muted">
            Line = where you should be by now
          </p>
        </div>
      </section>

      <p className="text-center text-xs text-muted">Build step 1 of 9</p>
    </main>
  );
}
