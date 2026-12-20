"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Flame, Sprout } from "lucide-react";
import { Picture } from "@/components/ui/Picture";
import { buildStreakAndHeatmap, localDateKey } from "@/lib/streak-calc";
import {
  bestDay,
  dayTotals,
  formatCount,
  levelFor,
  longestRun,
  milestoneDates,
  monthOf,
  monthStats,
  weekdayRhythm,
  type DayLog,
  type Level,
} from "@/lib/consistency";
import { MonthCalendar } from "@/components/consistency/MonthCalendar";
import { DayDetail } from "@/components/consistency/DayDetail";
import { YearStrip } from "@/components/consistency/YearStrip";
import { Rhythm } from "@/components/consistency/Rhythm";
import { Medals } from "@/components/consistency/Medals";

// The page the dashboard's streak card opens. One flat hero with the streak, three
// records you can tap, a month calendar you can swipe and tap through, the past year
// at a glance, your week's rhythm and streak medals. The look lives in app/globals.css
// under "Flat style" and "Consistency page".

type Props = {
  /** Every day with words in the last 400 days or so, with how each split across stories. */
  days: DayLog[];
  /** The server's date (UTC). The first render uses it so server and browser agree; the browser's own day replaces it a moment later. */
  serverToday: string;
  /** Today's pace summed over every story that has a goal and a deadline; 0 when none does. */
  dailyGoal: number;
  /** The story "Write today" opens: the one touched most recently that the writer can write in. */
  continueId: string | null;
};

export function ConsistencyView({ days, serverToday, dailyGoal, continueId }: Props) {
  // "Today" is the writer's own calendar day, which only the browser knows.
  const [today, setToday] = useState(serverToday);
  useEffect(() => {
    const sync = () => setToday(localDateKey());
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  // What the writer has chosen to look at. Until they choose, the page follows today.
  const [picked, setPicked] = useState<string | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const [dir, setDir] = useState<-1 | 0 | 1>(0);
  const selected = picked ?? today;
  const month = shown ?? monthOf(today);

  const totals = useMemo(() => dayTotals(days), [days]);
  const logs = useMemo(() => new Map(days.map((d) => [d.date, d] as const)), [days]);
  const streak = useMemo(() => buildStreakAndHeatmap(days, today, 1).streak, [days, today]);
  const longest = useMemo(() => longestRun(days), [days]);
  const best = useMemo(() => bestDay(days), [days]);
  const rhythm = useMemo(() => weekdayRhythm(days, today), [days, today]);
  const reached = useMemo(() => milestoneDates(days), [days]);
  const thisMonth = useMemo(() => monthStats(days, monthOf(today)), [days, today]);
  const fullest = useMemo(() => Math.max(0, ...Array.from(totals.values())), [totals]);
  // The calendar goes back to the month of the first words, and no further.
  const minMonth = useMemo(() => {
    let first = "";
    for (const [date, words] of totals) if (words > 0 && (!first || date < first)) first = date;
    return first && monthOf(first) < monthOf(today) ? monthOf(first) : monthOf(today);
  }, [totals, today]);

  const wordsOn = (date: string) => Math.max(0, totals.get(date) ?? 0);
  const levelOf = (words: number): Level => levelFor(words, dailyGoal, fullest);
  const wroteToday = wordsOn(today) > 0;

  const calendarRef = useRef<HTMLDivElement>(null);
  // Show a day: select it and bring its month up. From things that sit away from the calendar
  // (the records, the year), also scroll the calendar into view so the tap visibly does something.
  function goTo(date: string, scroll = false) {
    const target = monthOf(date);
    setDir(target > month ? 1 : target < month ? -1 : 0);
    setShown(target);
    setPicked(date);
    if (scroll) {
      requestAnimationFrame(() => {
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        calendarRef.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
      });
    }
  }

  const note =
    streak > 0 && wroteToday
      ? "You've written today. Come back tomorrow to keep it going."
      : streak > 0
        ? "Write something today to keep your streak alive."
        : longest
          ? "A new streak starts with one day. A sentence counts."
          : "Write a few words today and your first streak begins.";
  const cta = continueId
    ? { href: `/editor/${continueId}`, label: wroteToday ? "Keep writing" : "Write today" }
    : { href: "/projects/new", label: "Start a story" };

  return (
    <div className="pl-cons">
      <header className="pl-cons-head">
        <Link href="/dashboard" className="pl-cons-back" aria-label="Back to dashboard">
          <ChevronLeft size={22} strokeWidth={1.6} />
        </Link>
        <h1 className="pl-cons-title">Consistency</h1>
        <span />
      </header>

      <main className="pl-cons-main">
        <section className="pl-cons-hero">
          <Picture icon={streak > 0 ? Flame : Sprout} scene="sprigs" perch />
          <p className="pl-cons-streak">
            <span className="pl-cons-count">{streak}</span>{" "}
            <span className="pl-cons-unit">{streak === 1 ? "day in a row" : "days in a row"}</span>
          </p>
          <p className="pl-cons-note">{note}</p>
          <Link href={cta.href} className="pl-btn pl-btn--primary pl-cons-cta">
            {cta.label}
          </Link>
        </section>

        <div className="pl-cons-chips">
          <button type="button" className="pl-cons-chip" disabled={!longest} onClick={() => longest && goTo(longest.end, true)}>
            <span className="pl-cons-chip-n">{longest ? formatCount(longest.length) : "0"}</span>
            <span className="pl-cons-chip-l">{longest?.length === 1 ? "day, longest streak" : "days, longest streak"}</span>
          </button>
          <button type="button" className="pl-cons-chip" onClick={() => goTo(today, true)}>
            <span className="pl-cons-chip-n">{formatCount(thisMonth.daysWritten)}</span>
            <span className="pl-cons-chip-l">{thisMonth.daysWritten === 1 ? "day written this month" : "days written this month"}</span>
          </button>
          <button type="button" className="pl-cons-chip" disabled={!best} onClick={() => best && goTo(best.date, true)}>
            <span className="pl-cons-chip-n">{best ? formatCount(best.words) : "0"}</span>
            <span className="pl-cons-chip-l">{best?.words === 1 ? "word on your best day" : "words on your best day"}</span>
          </button>
        </div>

        <div ref={calendarRef} className="pl-cons-block">
          <MonthCalendar
            month={month}
            minMonth={minMonth}
            maxMonth={monthOf(today)}
            today={today}
            selected={selected}
            dir={dir}
            goal={dailyGoal}
            wordsOn={wordsOn}
            levelOf={levelOf}
            onMonth={(next, step) => {
              setDir(step);
              setShown(next);
            }}
            onSelect={setPicked}
          />
          <DayDetail date={selected} log={logs.get(selected)} today={today} streak={streak} goal={dailyGoal} />
        </div>

        <YearStrip today={today} selected={selected} wordsOn={wordsOn} levelOf={levelOf} onPick={(date) => goTo(date, true)} />
        <Rhythm avg={rhythm.avg} best={rhythm.best} />
        <Medals streak={streak} longest={longest?.length ?? 0} reached={reached} />
      </main>
    </div>
  );
}
