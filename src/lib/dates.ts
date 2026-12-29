// Date helpers. Dates are plain "YYYY-MM-DD" strings, always in the
// person's own time zone, so "today" means today where they live.

const DAY = 86_400_000;

/**
 * The day Onpace starts counting. Before this day nothing is measured:
 * no pace, no streaks, no missed habits, no ticks and no goal emails.
 * Goals saved with an earlier start date begin on this day instead.
 */
export const COUNT_FROM = "2027-01-01";

/** The first moment of that day, in Nigerian time. */
export const COUNT_FROM_TIME = `${COUNT_FROM}T00:00:00+01:00`;

/** Has counting begun on this date? */
export function hasBegun(today: string): boolean {
  return today >= COUNT_FROM;
}

export function todayIn(timeZone: string): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function toMs(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** Whole days from a to b (b minus a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toMs(b) - toMs(a)) / DAY);
}

export function addDays(date: string, days: number): string {
  return new Date(toMs(date) + days * DAY).toISOString().slice(0, 10);
}

/** 0 = Sunday, 1 = Monday ... 6 = Saturday */
export function weekday(date: string): number {
  return new Date(toMs(date)).getUTCDay();
}

/** The Monday of the week that contains this date. */
export function weekStart(date: string): string {
  return addDays(date, -((weekday(date) + 6) % 7));
}

/** Where we are in the calendar year: day, week (1 to 52) and % elapsed. */
export function yearInfo(today: string) {
  // Before the first day, the year we track has not started yet.
  if (!hasBegun(today)) return { year: Number(COUNT_FROM.slice(0, 4)), week: 0, elapsed: 0 };
  const year = Number(today.slice(0, 4));
  const dayOfYear = daysBetween(`${year}-01-01`, today) + 1;
  const daysInYear = daysBetween(`${year}-01-01`, `${year + 1}-01-01`);
  return {
    year,
    week: Math.min(52, Math.floor((dayOfYear - 1) / 7) + 1),
    elapsed: dayOfYear / daysInYear,
  };
}

/** "14 Jul", or with options any other style. */
export function formatDate(
  date: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
): string {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(
    new Date(toMs(date)),
  );
}
