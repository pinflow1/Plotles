"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import { buildStreakAndHeatmap, localDateKey, weekdayOf, type HeatmapDay } from "@/lib/streak-calc";
import { PATTERN_TEXT, readPatterns } from "@/lib/writing-patterns";
import { WritingPatternsPanel } from "@/components/dashboard/WritingPatternsPanel";

// With an active daily goal to measure against (dailyGoalTotal > 0): three
// steps up to fully reached. Without one, any day with words at all still
// gets a clear, solid color rather than fading based on an arbitrary word
// count — the point is showing up, not hitting a number nobody set.
function intensityClass(words: number, dailyGoalTotal: number): string {
  if (words <= 0) return "bg-active";
  if (dailyGoalTotal > 0) {
    const ratio = words / dailyGoalTotal;
    if (ratio >= 1) return "bg-strong";
    if (ratio >= 0.5) return "bg-strong/65";
    return "bg-strong/35";
  }
  return "bg-strong/55";
}

// Arrange the flat 90-day array into GitHub-style weekly columns, padding
// the first (partial) week so every column lines up Sun–Sat.
function toWeeks(days: HeatmapDay[]): (HeatmapDay | null)[][] {
  if (days.length === 0) return [];
  const firstDow = weekdayOf(days[0].date);
  const padded: (HeatmapDay | null)[] = [...Array(firstDow).fill(null), ...days];
  const weeks: (HeatmapDay | null)[][] = [];
  for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7));
  return weeks;
}

export function StreakHeatmap({ days, dailyGoalTotal }: { days: HeatmapDay[]; dailyGoalTotal: number }) {
  // The writer's own calendar day only exists in the browser, so the grid is
  // built after mount. Building it on the server would use the server's
  // clock (UTC) and put late-night writing in the wrong cell.
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    const update = () => setToday(localDateKey());
    update();
    // Pick up a new day if the page was left open past midnight.
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const { streak, heatmap } = useMemo(
    () => (today ? buildStreakAndHeatmap(days, today) : { streak: 0, heatmap: [] as HeatmapDay[] }),
    [days, today]
  );
  const weeks = toWeeks(heatmap);

  // The row under the card opens a plain-language read of how this writer
  // writes: see lib/writing-patterns.ts.
  const [open, setOpen] = useState(false);
  const patterns = useMemo(() => (heatmap.length > 0 ? readPatterns(heatmap) : null), [heatmap]);

  return (
    <section className="mt-2 rounded-2xl bg-surface">
      {/* The card opens the consistency page (pl-streak-card, in globals.css, keeps its corners round when focused). */}
      <Link
        href="/consistency"
        aria-label={today ? `${streak} day${streak === 1 ? "" : "s"} in a row. See your consistency.` : "See your consistency."}
        className="pl-streak-card block rounded-2xl p-5 active:opacity-90"
      >
        <div className="flex items-baseline gap-2">
          <span className="font-serif text-3xl text-text">{today ? streak : "–"}</span>
          <span className="text-sm text-text-soft">day{streak === 1 ? "" : "s"} in a row</span>
          <ChevronRight size={18} strokeWidth={1.6} className="ml-auto self-center text-text-soft" />
        </div>

        <div className="mt-4 flex gap-[3px] overflow-x-auto scrollbar-hide">
          {today
            ? weeks.map((week, i) => (
                <div key={i} className="flex flex-col gap-[3px]">
                  {week.map((day, j) =>
                    day ? (
                      <div
                        key={j}
                        title={`${day.date}: ${day.words} word${day.words === 1 ? "" : "s"}`}
                        className={`h-[11px] w-[11px] rounded-[2px] ${intensityClass(day.words, dailyGoalTotal)}`}
                      />
                    ) : (
                      <div key={j} className="h-[11px] w-[11px]" />
                    )
                  )}
                </div>
              ))
            : Array.from({ length: 13 }, (_, i) => (
                <div key={i} className="flex flex-col gap-[3px]">
                  {Array.from({ length: 7 }, (_, j) => (
                    <div key={j} className="h-[11px] w-[11px] rounded-[2px] bg-active/60" />
                  ))}
                </div>
              ))}
        </div>
        <div className="mt-2 text-[11px] text-text-soft">
          Last 90 days{dailyGoalTotal > 0 ? " · full color means you hit that day's goal" : ""}
        </div>
      </Link>

      {patterns && (
        <div className="px-5 pb-4">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="flex w-full items-center gap-1 text-left text-xs text-text-soft"
          >
            How you write: {PATTERN_TEXT[patterns.kind].title}
            <ChevronDown size={14} strokeWidth={1.8} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
          </button>
          {open && <WritingPatternsPanel patterns={patterns} spanDays={heatmap.length} />}
        </div>
      )}
    </section>
  );
}
