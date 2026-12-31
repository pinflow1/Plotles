import { weekdayOf, type HeatmapDay } from "@/lib/streak-calc";

// What the last stretch of writing says about how someone writes. It reads the
// same per-day word totals the heatmap draws (oldest day first, today last) and
// only describes: nothing here grades a writer or compares them with anyone.
//
// The tendency looks at the last 28 days, four whole weeks:
//   consistent       16 or more writing days (about four a week or better)
//   steady           8 to 15 writing days
//   in bursts        fewer than 8, written in spurts
//   paused           nothing written for 14 days or more
//   getting started  fewer than 4 writing days in all, too little to read yet
export type PatternKind = "getting-started" | "paused" | "consistent" | "steady" | "in-bursts";

export type WritingPatterns = {
  kind: PatternKind;
  activeDays: number; // days with any writing, out of the days given
  longestRun: number; // most days in a row
  averageWords: number; // on a day that was written
  bestWeekday: number | null; // 0 = Sunday … 6 = Saturday: where most words land
  bestDay: HeatmapDay | null;
  last30: number; // words
  before30: number; // words in the 30 days before those
};

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export const PATTERN_TEXT: Record<PatternKind, { title: string; summary: string }> = {
  "getting-started": {
    title: "Getting started",
    summary: "There isn't enough history yet to see a pattern. A few more days of writing will fill this in.",
  },
  paused: {
    title: "Paused",
    summary:
      "It has been a while since your last session. The easiest way back is a small one: a few lines is enough to start the habit again.",
  },
  consistent: {
    title: "Consistent",
    summary:
      "You show up on most days. That habit is what finishes a book, and it counts for more than how many words each day holds.",
  },
  steady: {
    title: "Steady",
    summary:
      "You write a few times a week. It is a rhythm that is easy to keep, and a little more on the days you already write adds up fast.",
  },
  "in-bursts": {
    title: "In bursts",
    summary:
      "You tend to write in bursts, with quieter stretches in between. That works for many writers; a short, regular slot can make the quiet stretches shorter.",
  },
};

function total(days: HeatmapDay[]): number {
  return days.reduce((sum, d) => sum + d.words, 0);
}

/** `days` must be in date order, oldest first, with today last. */
export function readPatterns(days: HeatmapDay[]): WritingPatterns {
  const wrote = (d: HeatmapDay) => d.words > 0;
  const activeDays = days.filter(wrote).length;
  const activeDays28 = days.slice(-28).filter(wrote).length;

  let longestRun = 0;
  let run = 0;
  for (const d of days) {
    run = wrote(d) ? run + 1 : 0;
    longestRun = Math.max(longestRun, run);
  }

  const averageWords = activeDays > 0 ? Math.round(total(days) / activeDays) : 0;

  const byWeekday = [0, 0, 0, 0, 0, 0, 0];
  let bestDay: HeatmapDay | null = null;
  for (const d of days) {
    byWeekday[weekdayOf(d.date)] += d.words;
    if (d.words > 0 && (bestDay === null || d.words > bestDay.words)) bestDay = d;
  }
  const mostWords = Math.max(...byWeekday);
  const bestWeekday = mostWords > 0 ? byWeekday.indexOf(mostWords) : null;

  let daysSinceLast: number | null = null;
  for (let i = days.length - 1; i >= 0; i--) {
    if (wrote(days[i])) {
      daysSinceLast = days.length - 1 - i;
      break;
    }
  }

  let kind: PatternKind;
  if (activeDays < 4) kind = "getting-started";
  else if (daysSinceLast !== null && daysSinceLast >= 14) kind = "paused";
  else if (activeDays28 >= 16) kind = "consistent";
  else if (activeDays28 >= 8) kind = "steady";
  else kind = "in-bursts";

  return {
    kind,
    activeDays,
    longestRun,
    averageWords,
    bestWeekday,
    bestDay,
    last30: total(days.slice(-30)),
    before30: total(days.slice(-60, -30)),
  };
}
