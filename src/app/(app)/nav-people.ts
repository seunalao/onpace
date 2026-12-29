import type { AppData } from "@/lib/data";
import type { NavPerson } from "@/components/nav";
import { percent } from "@/lib/format";

/** The people list for the sidebar and the switcher. */
export function navPeople(data: AppData): NavPerson[] {
  return data.people.map((p) => ({
    id: p.id,
    name: p.name,
    isMe: p.isMe,
    sub: p.visible
      ? `${p.summary.goals} goal${p.summary.goals === 1 ? "" : "s"}, ${percent(p.summary.progress)}`
      : "Goals not shared",
  }));
}
