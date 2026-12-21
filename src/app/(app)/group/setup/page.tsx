// Screen 3: Set up your group.
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Avatar, Card, Field, PageHeader, Switch } from "@/components/ui";
import { loadApp } from "@/lib/data";
import { inviteMember, removeMember, saveGroup } from "../../actions";

export default async function GroupSetupPage() {
  const data = await loadApp();
  const { group, members, myMembership } = data;
  const isAdmin = myMembership?.role === "admin";

  return (
    <div className="space-y-6 lg:max-w-xl">
      <PageHeader
        title={group ? "Your group" : "Set up your group"}
        sub="Invite the people you want to grow with. Everyone gets their own goals and their own email reminders."
      />

      {(!group || isAdmin) && (
        <ActionForm action={saveGroup} submit={group ? "Save group" : "Create group"} className="space-y-5">
          {group && <input type="hidden" name="group_id" value={group.id} />}
          <Field label="Group name" name="name" defaultValue={group?.name ?? ""} placeholder="For example: Family" required />
          <Card className="divide-y divide-ink/5">
            <Switch name="members_can_view" defaultChecked={group?.members_can_view ?? true} label="Members can see each other's goals" hint="So you can cheer each other on" />
            <Switch name="shared_goals" defaultChecked={group?.shared_goals ?? true} label="Shared group goals" hint="Goals that belong to everyone" />
          </Card>
        </ActionForm>
      )}

      {group && !isAdmin && (
        <Card>
          <p className="text-lg font-bold">{group.name}</p>
          <p className="mt-1 text-sm text-muted">Only the group admin can change the name, settings and members.</p>
        </Card>
      )}

      {group && (
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Members</h2>
            <span className="text-muted">{members.length} of 8</span>
          </div>
          <ul className="mt-4 space-y-4">
            {members.map((m, i) => {
              const person = data.people.find((p) => p.id === m.user_id);
              const name = person?.name ?? m.invited_email;
              const you = m.user_id === data.user.id;
              const badge =
                m.role === "admin"
                  ? "bg-primary/10 text-primary"
                  : m.status === "joined"
                    ? "bg-onpace/10 text-onpace"
                    : "bg-behind/10 text-behind";
              return (
                <li key={m.id} className="flex items-center gap-3">
                  <Avatar name={name} index={i} size="h-11 w-11" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{name}{you && " (you)"}</p>
                    <p className="truncate text-sm text-muted">{m.invited_email}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${badge}`}>
                    {m.role === "admin" ? "Admin" : m.status === "joined" ? "Joined" : "Invited"}
                  </span>
                  {isAdmin && m.role !== "admin" && (
                    <form action={removeMember}>
                      <input type="hidden" name="member_id" value={m.id} />
                      <button className="text-sm text-muted hover:text-offtrack" aria-label={`Remove ${name}`}>
                        Remove
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
          {isAdmin && members.length < 8 && (
            <ActionForm
              action={inviteMember}
              submit="Invite"
              className="mt-5 flex flex-wrap gap-3 [&>p]:w-full"
              buttonClass="rounded-2xl bg-primary px-5 py-3 font-bold text-white disabled:opacity-60"
            >
              <input type="hidden" name="group_id" value={group.id} />
              <input
                name="email"
                type="email"
                placeholder="Add another email"
                required
                className="min-w-0 flex-1 rounded-2xl border border-ink/10 px-4 py-3 outline-none focus:border-primary"
              />
            </ActionForm>
          )}
          <p className="mt-4 text-sm text-muted">
            Invited people join automatically when they sign up or log in with that email.
          </p>
        </Card>
      )}

      {group && (
        <Link href="/group" className="block w-full rounded-2xl bg-primary px-4 py-4 text-center font-bold text-white">
          Continue
        </Link>
      )}
    </div>
  );
}
