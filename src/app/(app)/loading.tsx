// Shows the instant you tap, if the next screen is not ready yet.
// The bottom bar and sidebar stay in place around it.
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse space-y-6">
      <div className="space-y-3">
        <div className="h-4 w-32 rounded-full bg-ink/5" />
        <div className="h-9 w-56 rounded-xl bg-ink/10" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-44 rounded-card bg-white shadow-card" />
        <div className="h-44 rounded-card bg-white shadow-card" />
        <div className="h-28 rounded-card bg-white shadow-card" />
      </div>
    </div>
  );
}
