// The "you vs plan" chart on the goal detail screen. Plain SVG, no library.
import { daysBetween, formatDate } from "@/lib/dates";

export function PaceChart({
  start,
  deadline,
  today,
  target,
  points,
  color,
  checkpoints = [],
}: {
  start: string;
  deadline: string;
  today: string;
  target: number;
  /** Cumulative progress: [date, total so far], oldest first. */
  points: [string, number][];
  color: string;
  /** The person's own plan points: [date, total by then]. */
  checkpoints?: [string, number][];
}) {
  const W = 320;
  const H = 150;
  const pad = 6;
  const span = Math.max(1, daysBetween(start, deadline));
  const top = Math.max(target, ...points.map((p) => p[1]), 1);
  const x = (d: string) => pad + (Math.min(span, Math.max(0, daysBetween(start, d))) / span) * (W - 2 * pad);
  const y = (v: number) => H - pad - (v / top) * (H - 2 * pad);

  // Step line: flat until the next check-in, then up.
  const end = today < deadline ? today : deadline;
  const pts: [number, number][] = [[x(start), y(0)]];
  let last = 0;
  for (const [d, v] of points) {
    if (d < start || d > end) continue;
    pts.push([x(d), y(last)], [x(d), y(v)]);
    last = v;
  }
  pts.push([x(end), y(last)]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const area = `${line} L${x(end).toFixed(1)},${y(0)} L${x(start)},${y(0)} Z`;
  const [ex, ey] = pts[pts.length - 1];

  // The plan: a straight line, or a line through each checkpoint.
  const knots: [string, number][] = [[start, 0], ...[...checkpoints].sort((a, b) => a[0].localeCompare(b[0]))];
  if (knots[knots.length - 1][0] < deadline) knots.push([deadline, target]);
  const planPoints = knots.map(([d, v]) => `${x(d).toFixed(1)},${y(v).toFixed(1)}`).join(" ");

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Your progress compared with the plan">
        <line x1={pad} y1={y(0)} x2={W - pad} y2={y(0)} stroke="#E5E7EB" />
        <polyline points={planPoints} fill="none" stroke="#A0A8B8" strokeWidth={2} strokeDasharray="5 5" />
        <path d={area} fill={color} opacity={0.12} />
        <path d={line} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" />
        <circle cx={ex} cy={ey} r={5} fill="white" stroke={color} strokeWidth={3} />
        <text x={W - pad} y={y(target) + 16} textAnchor="end" fontSize={11} fill="#6B7280">
          Plan by {formatDate(deadline)}
        </text>
      </svg>
      <figcaption className="mt-2 flex gap-5 text-sm text-muted">
        <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} /> You</span>
        <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-done" /> Where you should be</span>
      </figcaption>
    </figure>
  );
}
