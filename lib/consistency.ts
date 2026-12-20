import { addDays, dayDiff, weekdayOf } from "@/lib/streak-calc";

// The sums and calendar maths behind the consistency page (components/consistency).
// A "day" is a plain calendar date like "2026-10-17" and a "month" is "2026-10", the
// same way lib/streak-calc.ts treats them: strings that are counted, never moments in
// time, so time zones can't move anything. Weeks start on Monday.

export type StoryWords = { id: string; title: string; words: number };
/** One day the writer wrote, with how the words split across their stories. */
export type DayLog = { date: string; words: number; stories: StoryWords[] };
/** How full a day looks: 0 is an empty day, 4 is the fullest. */
export type Level = 0 | 1 | 2 | 3 | 4;
export type Run = { length: number; start: string; end: string };

/** Streak lengths worth a medal. */
export const MILESTONES = [3, 7, 14, 30, 60, 100] as const;

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// ── totals ───────────────────────────────────────────────────────────────────

/** Words per date (entries for the same date are added together). */
export function dayTotals(days: { date: string; words: number }[]): Map<string, number> {
  const byDay = new Map<string, number>();
  for (const d of days) byDay.set(d.date, (byDay.get(d.date) ?? 0) + d.words);
  return byDay;
}

function writtenDates(days: { date: string; words: number }[]): string[] {
  return Array.from(dayTotals(days))
    .filter(([, words]) => words > 0)
    .map(([date]) => date)
    .sort();
}

// ── streaks ──────────────────────────────────────────────────────────────────

/** Every run of consecutive written days, oldest first. */
export function runs(days: { date: string; words: number }[]): Run[] {
  const out: Run[] = [];
  let start = "";
  let prev = "";
  let length = 0;
  for (const date of writtenDates(days)) {
    if (length > 0 && dayDiff(date, prev) === 1) {
      length += 1;
    } else {
      if (length > 0) out.push({ length, start, end: prev });
      start = date;
      length = 1;
    }
    prev = date;
  }
  if (length > 0) out.push({ length, start, end: prev });
  return out;
}

/** The longest run of consecutive written days; when two are equally long, the more recent one. */
export function longestRun(days: { date: string; words: number }[]): Run | null {
  let best: Run | null = null;
  for (const run of runs(days)) if (!best || run.length >= best.length) best = run;
  return best;
}

/** The day each milestone was first reached, i.e. the day a run grew to that length. */
export function milestoneDates(days: { date: string; words: number }[]): Map<number, string> {
  const out = new Map<number, string>();
  for (const run of runs(days)) {
    for (const m of MILESTONES) {
      if (run.length < m) continue;
      const when = addDays(run.start, m - 1);
      const earlier = out.get(m);
      if (!earlier || when < earlier) out.set(m, when);
    }
  }
  return out;
}

/** The next milestone above the current streak, or null once all of them are earned. */
export function nextMilestone(streak: number): number | null {
  return MILESTONES.find((m) => m > streak) ?? null;
}

// ── records and rhythm ───────────────────────────────────────────────────────

/** The day with the most words; when two tie, the more recent one. */
export function bestDay(days: { date: string; words: number }[]): { date: string; words: number } | null {
  let best: { date: string; words: number } | null = null;
  for (const [date, words] of dayTotals(days)) {
    if (words > 0 && (!best || words > best.words || (words === best.words && date > best.date))) best = { date, words };
  }
  return best;
}

export function monthStats(days: { date: string; words: number }[], month: string): { daysWritten: number; words: number } {
  let daysWritten = 0;
  let words = 0;
  for (const [date, w] of dayTotals(days)) {
    if (w > 0 && date.startsWith(`${month}-`)) {
      daysWritten += 1;
      words += w;
    }
  }
  return { daysWritten, words };
}

/**
 * Average words on each weekday (Monday first) over the `weeks` complete weeks before
 * today. Days with nothing written count as zero, so it shows a typical week rather
 * than a best one. Today is left out because it isn't over yet. `best` is the index of
 * the strongest weekday, or null when nothing was written at all.
 */
export function weekdayRhythm(
  days: { date: string; words: number }[],
  todayKey: string,
  weeks = 12
): { avg: number[]; best: number | null } {
  const byDay = dayTotals(days);
  const sums = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 1; i <= weeks * 7; i++) {
    const key = addDays(todayKey, -i);
    sums[(weekdayOf(key) + 6) % 7] += Math.max(0, byDay.get(key) ?? 0);
  }
  const avg = sums.map((sum) => Math.round(sum / weeks));
  const top = Math.max(...avg);
  return { avg, best: top > 0 ? avg.indexOf(top) : null };
}

/**
 * How full a written day looks. Against a daily goal: a third of it, two thirds, all of
 * it. Without one: against the writer's own fullest day (a quarter, half, three quarters).
 */
export function levelFor(words: number, goal: number, fullest: number): Level {
  if (words <= 0) return 0;
  if (goal > 0) {
    const ratio = words / goal;
    return ratio >= 1 ? 4 : ratio >= 2 / 3 ? 3 : ratio >= 1 / 3 ? 2 : 1;
  }
  const ratio = fullest > 0 ? words / fullest : 1;
  return ratio > 0.75 ? 4 : ratio > 0.5 ? 3 : ratio > 0.25 ? 2 : 1;
}

// ── months and weeks ─────────────────────────────────────────────────────────

export function monthOf(key: string): string {
  return key.slice(0, 7);
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + delta;
  return `${String(Math.floor(index / 12)).padStart(4, "0")}-${String((index % 12) + 1).padStart(2, "0")}`;
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate(); // day 0 of the next month is this month's last
}

/** The month as rows of seven days, Monday first. Spaces before the 1st and after the last are null. */
export function monthWeeks(month: string): (string | null)[][] {
  const lead = (weekdayOf(`${month}-01`) + 6) % 7;
  const cells: (string | null)[] = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth(month); d++) cells.push(`${month}-${String(d).padStart(2, "0")}`);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** `weeks` columns of seven days (Monday first) ending with the week that holds today. Days after today are null. */
export function yearColumns(todayKey: string, weeks = 53): (string | null)[][] {
  const thisMonday = addDays(todayKey, -((weekdayOf(todayKey) + 6) % 7));
  const first = addDays(thisMonday, -(weeks - 1) * 7);
  const columns: (string | null)[][] = [];
  for (let c = 0; c < weeks; c++) {
    const column: (string | null)[] = [];
    for (let r = 0; r < 7; r++) {
      const key = addDays(first, c * 7 + r);
      column.push(key > todayKey ? null : key);
    }
    columns.push(column);
  }
  return columns;
}

/** For each column of yearColumns, the short month name where a new month begins, otherwise null. */
export function yearMonthLabels(columns: (string | null)[][]): (string | null)[] {
  const labels = columns.map((column, c) => {
    const monday = column[0];
    if (!monday) return null;
    const month = monthOf(monday);
    const before = c > 0 ? columns[c - 1][0] : null;
    return before && monthOf(before) === month ? null : shortMonth(month);
  });
  // The first column may only be the tail end of a month; drop its name rather than let it collide with the next.
  const next = labels.findIndex((label, c) => c > 0 && label !== null);
  if (labels[0] && next !== -1 && next <= 3) labels[0] = null;
  return labels;
}

// ── words for people ─────────────────────────────────────────────────────────

/** "Wednesday 16 December" */
export function formatDay(key: string): string {
  const [, m, d] = key.split("-").map(Number);
  return `${DAY_NAMES[weekdayOf(key)]} ${d} ${MONTH_NAMES[m - 1]}`;
}

/** "December 2026" */
export function formatMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

/** "Dec" */
export function shortMonth(month: string): string {
  return MONTH_NAMES[Number(month.slice(5, 7)) - 1].slice(0, 3);
}

/** "Wednesday" for a Monday-first weekday index (0 = Monday). */
export function weekdayName(index: number): string {
  return DAY_NAMES[(index + 1) % 7];
}

/** 1240 becomes "1,240". Written out by hand so the server and the browser can never disagree. */
export function formatCount(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${formatCount(n)} ${n === 1 ? one : many}`;
}
