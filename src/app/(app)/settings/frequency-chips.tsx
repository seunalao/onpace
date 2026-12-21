"use client";
// Daily / Weekly / Monthly / Quarterly chips. Each is a checkbox underneath.
import { useState } from "react";

export default function FrequencyChips(props: { daily: boolean; weekly: boolean; monthly: boolean; quarterly: boolean }) {
  const [on, setOn] = useState(props);
  const chips = [
    ["daily", "Daily"],
    ["weekly", "Weekly"],
    ["monthly", "Monthly"],
    ["quarterly", "Quarterly"],
  ] as const;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {chips.map(([key, label]) => (
        <label
          key={key}
          className={`cursor-pointer rounded-full border-2 px-5 py-2.5 font-semibold transition ${on[key] ? "border-primary bg-primary/10 text-primary" : "border-ink/10 bg-white text-ink/70"}`}
        >
          <input
            type="checkbox"
            name={key}
            checked={on[key]}
            onChange={(e) => setOn({ ...on, [key]: e.target.checked })}
            className="sr-only"
          />
          {label}
        </label>
      ))}
    </div>
  );
}
