"use client";

import { useState } from "react";
import { Award, Flame } from "lucide-react";
import { Popup, PopupButton } from "@/components/ui/Popup";
import { MILESTONES, formatDay, plural } from "@/lib/consistency";

// Streak medals. One for each length worth marking; the ones you have reached are solid,
// the rest are dashed outlines. A medal is earned by the longest run you have ever had
// (so it stays yours), and tapping one opens a pop-up that says what it is and, when it
// is earned, the day you got there.

const WORDS: Record<number, string> = {
  3: "Three days in a row. Starting is the hard part, and you did.",
  7: "A full week. This is where a habit starts to form.",
  14: "Two weeks without a gap. Writing is part of your routine now.",
  30: "A whole month. Very few people keep a promise to themselves this long.",
  60: "Sixty days, through busy weeks and tired evenings.",
  100: "A hundred days. That is a different kind of writer.",
};

export function Medals({ streak, longest, reached }: { streak: number; longest: number; reached: Map<number, string> }) {
  const [open, setOpen] = useState<number | null>(null);
  const next = MILESTONES.find((m) => m > longest) ?? null;
  const earned = open !== null && open <= longest;
  const when = open !== null ? reached.get(open) : undefined;

  return (
    <section className="pl-cons-card">
      <div className="pl-cons-h">
        <h2 className="pl-cons-h2">Streak medals</h2>
      </div>
      <div className="pl-cons-medals">
        {MILESTONES.map((m) => (
          <button
            key={m}
            type="button"
            className="pl-cons-medal"
            data-reached={String(m <= longest)}
            data-next={m === next ? "" : undefined}
            aria-label={`${m}-day streak, ${m <= longest ? "earned" : "not yet earned"}`}
            onClick={() => setOpen(m)}
          >
            <span className="pl-cons-medal-disc" aria-hidden="true">
              {m}
            </span>
            <span className="pl-cons-medal-l" aria-hidden="true">
              days
            </span>
          </button>
        ))}
      </div>
      <p className="pl-cons-line">
        {next === null
          ? "Every medal is yours. Keep the streak going."
          : streak > 0
            ? `Next medal: ${next} days in a row. ${plural(next - streak, "day")} to go.`
            : `Next medal: ${next} days in a row.`}
      </p>

      <Popup
        open={open !== null}
        onClose={() => setOpen(null)}
        placement="center"
        icon={earned ? Award : Flame}
        scene={earned ? "confetti" : "orbit"}
        title={`${open ?? ""}-day streak`}
        description={
          open === null
            ? undefined
            : earned
              ? `${WORDS[open] ?? ""}${when ? ` You got there on ${formatDay(when)}.` : ""}`
              : `Write ${open} days in a row to earn this one.${streak > 0 ? ` You're at ${streak}.` : ""}`
        }
        actions={
          <PopupButton data-autofocus onClick={() => setOpen(null)}>
            {earned ? "Nice" : "Got it"}
          </PopupButton>
        }
      />
    </section>
  );
}
