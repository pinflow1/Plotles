"use client";

import { useEffect, useMemo, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays } from "@/lib/streak-calc";
import { formatDay, formatMonth, monthOf, monthWeeks, plural, shiftMonth, type Level } from "@/lib/consistency";

// One month of round day dots, Monday first. Tap a day to look at it, swipe sideways or
// use the arrows to change month. With a keyboard: arrow keys walk through the days.
// How full a dot is comes from data-level (0 to 4), styled under "Consistency page" in
// app/globals.css.

type Props = {
  month: string;
  minMonth: string;
  maxMonth: string;
  today: string;
  selected: string;
  /** Which way the last month change went, so the new month can slide in from that side. */
  dir: -1 | 0 | 1;
  goal: number;
  wordsOn: (date: string) => number;
  levelOf: (words: number) => Level;
  onMonth: (month: string, step: -1 | 1) => void;
  onSelect: (date: string) => void;
};

const WEEKDAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

export function MonthCalendar({ month, minMonth, maxMonth, today, selected, dir, goal, wordsOn, levelOf, onMonth, onSelect }: Props) {
  const weeks = useMemo(() => monthWeeks(month), [month]);
  const gridRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  // Set by the arrow keys, so focus follows the selection even when the month changes under it.
  const keepFocus = useRef(false);

  useEffect(() => {
    if (!keepFocus.current) return;
    keepFocus.current = false;
    gridRef.current?.querySelector<HTMLElement>(`[data-date="${selected}"]`)?.focus();
  }, [selected, month]);

  function go(step: -1 | 1) {
    const next = shiftMonth(month, step);
    if (next < minMonth || next > maxMonth) return;
    onMonth(next, step);
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    const start = swipe.current;
    swipe.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    // A deliberate sideways swipe: long enough, and clearly more sideways than up or down.
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    go(dx < 0 ? 1 : -1);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" ? -7 : e.key === "ArrowDown" ? 7 : 0;
    if (step === 0) return;
    e.preventDefault();
    const active = document.activeElement;
    const from = (active instanceof HTMLElement && active.dataset.date) || selected;
    let next = addDays(from, step);
    if (next > today) next = today;
    if (next < `${minMonth}-01`) next = `${minMonth}-01`;
    if (next === selected) return; // already at the edge of what can be picked
    keepFocus.current = true;
    onSelect(next);
    if (monthOf(next) !== month) onMonth(monthOf(next), next > from ? 1 : -1);
  }

  // One day in the grid can be tabbed to: the selected one, or else the month's first.
  const firstOpen = weeks.flat().find((date) => date !== null && date <= today) ?? null;
  const tabTarget = monthOf(selected) === month && selected <= today ? selected : firstOpen;

  return (
    <section className="pl-cons-card" aria-label="Calendar">
      <div className="pl-cons-cal-head">
        <h2 className="pl-cons-month" aria-live="polite">
          {formatMonth(month)}
        </h2>
        <div className="pl-cons-nav">
          <button type="button" className="pl-cons-nav-btn" aria-label="Previous month" disabled={month <= minMonth} onClick={() => go(-1)}>
            <ChevronLeft size={20} strokeWidth={1.6} />
          </button>
          <button type="button" className="pl-cons-nav-btn" aria-label="Next month" disabled={month >= maxMonth} onClick={() => go(1)}>
            <ChevronRight size={20} strokeWidth={1.6} />
          </button>
        </div>
      </div>

      <div className="pl-cons-dow" aria-hidden="true">
        {WEEKDAY_LETTERS.map((letter, i) => (
          <span key={i}>{letter}</span>
        ))}
      </div>

      <div
        key={month}
        ref={gridRef}
        className="pl-cons-grid"
        data-dir={String(dir)}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") swipe.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          swipe.current = null;
        }}
      >
        {weeks.flat().map((date, i) => {
          if (!date) return <span key={`blank-${i}`} />;
          const words = wordsOn(date);
          const future = date > today;
          const label = `${formatDay(date)}${date === today ? ", today" : ""}${future ? "" : `, ${words > 0 ? plural(words, "word") : "nothing written"}`}`;
          return (
            <button
              key={date}
              type="button"
              className="pl-cons-day"
              data-date={date}
              data-level={future ? undefined : String(levelOf(words))}
              data-today={date === today ? "" : undefined}
              aria-pressed={date === selected}
              aria-label={label}
              disabled={future}
              tabIndex={date === tabTarget ? 0 : -1}
              onClick={() => onSelect(date)}
            >
              {Number(date.slice(8))}
            </button>
          );
        })}
      </div>

      <div className="pl-cons-legend">
        <span>{goal > 0 ? "Solid means you hit your daily goal." : "Solid is your fullest day."}</span>
        <span className="pl-cons-legend-dots" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((level) => (
            <i key={level} data-level={String(level)} />
          ))}
        </span>
      </div>
    </section>
  );
}
