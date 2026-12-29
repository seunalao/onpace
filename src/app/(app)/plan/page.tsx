// My yearly plan: roadmap by quarter and month, plus loading a plan.
import { Roadmap } from "@/components/plan";
import { Card, PageHeader } from "@/components/ui";
import { loadApp } from "@/lib/data";
import { PLANS } from "@/lib/plans-2027";
import { importPlan } from "../actions";

export default async function PlanPage() {
  const data = await loadApp();
  const me = data.me;
  const year = me.roadmap[0]?.due_date.slice(0, 4) ?? "2027";

  return (
    <>
      <PageHeader kicker="Annual plan" title={`${year} roadmap`} sub={me.planTitle || "Your plan for the year, quarter by quarter."} />

      {!me.planTitle && (
        <Card>
          <h2 className="text-lg font-bold">Load my 2027 plan</h2>
          <p className="mt-1 text-sm text-muted">
            Adds your goals, checkpoints, quarterly and monthly roadmap, weekly checklist and weekly rhythm to your own tab.
            Pick your own plan. You can edit everything afterwards.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {PLANS.map((p) => (
              <form key={p.key} action={importPlan}>
                <input type="hidden" name="plan" value={p.key} />
                <button className="w-full rounded-2xl bg-primary px-4 py-3.5 font-bold text-white">{p.label}</button>
              </form>
            ))}
          </div>
        </Card>
      )}

      <Roadmap person={me} data={data} editable />
    </>
  );
}
