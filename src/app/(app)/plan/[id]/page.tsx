// Someone else's roadmap, view only.
import { notFound, redirect } from "next/navigation";
import { Roadmap } from "@/components/plan";
import { Card, PageHeader } from "@/components/ui";
import { loadApp } from "@/lib/data";

export default async function PersonPlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await loadApp();
  if (id === data.user.id) redirect("/plan");
  const person = data.people.find((p) => p.id === id);
  if (!person) notFound();
  return (
    <>
      <PageHeader kicker={`${person.name}'s annual plan`} title="Roadmap" sub={person.planTitle || undefined} />
      {person.visible ? (
        <Roadmap person={person} data={data} editable={false} />
      ) : (
        <Card><p className="text-muted">{person.name} has not shared their goals with the group.</p></Card>
      )}
    </>
  );
}
