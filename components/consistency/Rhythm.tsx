"use client";

import { useState } from "react";
import { formatCount, weekdayName } from "@/lib/consistency";

// Seven pill bars, Monday to Sunday: how many words you usually write on each weekday
// over the last twelve weeks. The strongest day starts selected; tap another to read its
// number. The bars grow in once when the page opens.

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

export function Rhythm({ avg, best }: { avg: number[]; best: number | null }) {
  const [picked, setPicked] = useState<number | null>(null);
  const index = picked ?? best;
  const top = Math.max(1, ...avg);

  const line =
    index === null
      ? "Write on a few days and your week takes shape here."
      : index === best
        ? `${weekdayName(index)}s are your strongest day, about ${formatCount(avg[index])} words.`
        : avg[index] > 0
          ? `On ${weekdayName(index)}s you write about ${formatCount(avg[index])} words.`
          : `You don't usually write on ${weekdayName(index)}s.`;

  return (
    <section className="pl-cons-card">
      <div className="pl-cons-h">
        <h2 className="pl-cons-h2">Your week</h2>
        <span className="pl-cons-sub">Last 12 weeks</span>
      </div>
      <div className="pl-cons-rhythm">
        {avg.map((words, i) => (
          <button
            key={i}
            type="button"
            className="pl-cons-rbtn"
            aria-pressed={i === index}
            aria-label={`${weekdayName(i)}, about ${formatCount(words)} words`}
            disabled={best === null}
            onClick={() => setPicked(i)}
          >
            <span className="pl-cons-rbox">
              <span
                className="pl-cons-pill"
                style={{ height: `${words > 0 ? Math.max(12, Math.round((words / top) * 100)) : 6}%`, animationDelay: `${i * 45}ms` }}
              />
            </span>
            <span className="pl-cons-letter" aria-hidden="true">
              {LETTERS[i]}
            </span>
          </button>
        ))}
      </div>
      <p className="pl-cons-line" aria-live="polite">
        {line}
      </p>
    </section>
  );
}
