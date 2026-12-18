"use client";

import { Fragment, useEffect, useMemo, useRef } from "react";
import { plural, yearColumns, yearMonthLabels, type Level } from "@/lib/consistency";

// The past year as a grid of small squares, one column per week (Monday first), scrolled
// to today. A tap on a day hands it to the calendar above. The grid is a shortcut: the
// calendar already offers every day to a keyboard or a screen reader, so this one is
// hidden from both rather than adding hundreds of tab stops.

export function YearStrip({
  today,
  selected,
  wordsOn,
  levelOf,
  onPick,
}: {
  today: string;
  selected: string;
  wordsOn: (date: string) => number;
  levelOf: (words: number) => Level;
  onPick: (date: string) => void;
}) {
  const columns = useMemo(() => yearColumns(today), [today]);
  const labels = useMemo(() => yearMonthLabels(columns), [columns]);
  const daysWritten = useMemo(() => columns.flat().filter((date) => date !== null && wordsOn(date) > 0).length, [columns, wordsOn]);
  const scroller = useRef<HTMLDivElement>(null);

  // Start at the right-hand end, where today is.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  return (
    <section className="pl-cons-card">
      <div className="pl-cons-h">
        <h2 className="pl-cons-h2">The past year</h2>
        <span className="pl-cons-sub">{plural(daysWritten, "day")} written</span>
      </div>
      <div
        ref={scroller}
        className="pl-cons-year"
        aria-hidden="true"
        tabIndex={-1}
        onClick={(e) => {
          const hit = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-date]") : null;
          if (hit?.dataset.date) onPick(hit.dataset.date);
        }}
      >
        <div className="pl-cons-year-grid">
          {columns.map((column, c) => (
            <Fragment key={c}>
              <span className="pl-cons-ml">{labels[c]}</span>
              {column.map((date, r) =>
                date ? (
                  <span
                    key={r}
                    className="pl-cons-yd"
                    data-date={date}
                    data-level={String(levelOf(wordsOn(date)))}
                    data-sel={date === selected ? "" : undefined}
                  />
                ) : (
                  <span key={r} className="pl-cons-yd" data-empty="" />
                )
              )}
            </Fragment>
          ))}
        </div>
      </div>
      <p className="pl-cons-hint">Tap a day to look at it.</p>
    </section>
  );
}
