import { PATTERN_TEXT, WEEKDAYS, type WritingPatterns } from "@/lib/writing-patterns";

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex-1">
      <div className="font-serif text-xl text-text">{value}</div>
      <div className="mt-0.5 text-[11px] leading-tight text-text-soft">{label}</div>
    </div>
  );
}

// "2026-12-14" -> "14 Dec", in the writer's own language and order.
function shortDate(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function trendSentence(p: WritingPatterns): string {
  const words = `${p.last30.toLocaleString()} word${p.last30 === 1 ? "" : "s"} in the last 30 days`;
  if (p.before30 <= 0) return `${words}.`;
  const change = Math.round(((p.last30 - p.before30) / p.before30) * 100);
  if (change === 0) return `${words}, the same as the 30 days before.`;
  return `${words}, ${Math.abs(change)}% ${change > 0 ? "up" : "down"} on the 30 days before.`;
}

export function WritingPatternsPanel({ patterns: p, spanDays }: { patterns: WritingPatterns; spanDays: number }) {
  return (
    <div className="mt-4 border-t border-divider pt-4">
      <p className="text-sm leading-relaxed text-text">{PATTERN_TEXT[p.kind].summary}</p>

      <div className="mt-4 flex gap-4">
        <Stat value={String(p.activeDays)} label={`days written of the last ${spanDays}`} />
        <Stat value={String(p.longestRun)} label={p.longestRun === 1 ? "day, longest run" : "days, longest run"} />
        <Stat value={p.averageWords.toLocaleString()} label="words on a writing day" />
      </div>

      <ul className="mt-4 space-y-1.5 text-sm text-text-soft">
        {p.bestWeekday !== null && <li>Most of your words land on {WEEKDAYS[p.bestWeekday]}s.</li>}
        {p.bestDay && <li>Your biggest day was {shortDate(p.bestDay.date)}, with {p.bestDay.words.toLocaleString()} word{p.bestDay.words === 1 ? "" : "s"}.</li>}
        <li>{trendSentence(p)}</li>
      </ul>
    </div>
  );
}
