import Link from "next/link";
import { formatCount, formatDay, type DayLog } from "@/lib/consistency";

// The day picked in the calendar (or the year strip): its words, how close it came to
// the daily goal, and which stories those words went to. The inner block is keyed by the
// date, so it settles in again each time another day is picked while the card itself
// stays put as the live region that tells screen readers what changed.

export function DayDetail({
  date,
  log,
  today,
  streak,
  goal,
}: {
  date: string;
  log: DayLog | undefined;
  today: string;
  streak: number;
  goal: number;
}) {
  const words = log?.words ?? 0;
  const isToday = date === today;
  const stories = (log?.stories ?? []).filter((story) => story.words > 0);
  const percent = goal > 0 ? Math.min(100, Math.round((words / goal) * 100)) : 0;

  return (
    <section className="pl-cons-card" aria-live="polite" aria-label="Selected day">
      <div key={date} className="pl-cons-detail">
        <div className="pl-cons-detail-head">
          <h2 className="pl-cons-h2">{formatDay(date)}</h2>
          {isToday ? <span className="pl-cons-tag">Today</span> : null}
        </div>

        {words > 0 ? (
          <>
            <p className="pl-cons-words">
              <span>{formatCount(words)}</span> {words === 1 ? "word" : "words"}
            </p>
            {goal > 0 ? (
              <>
                <div className="pl-cons-bar" aria-hidden="true">
                  <i style={{ width: `${percent}%` }} />
                </div>
                <p className="pl-cons-bar-note">
                  {words >= goal ? "You hit your daily goal." : `${percent}% of your daily goal of ${formatCount(goal)} words.`}
                </p>
              </>
            ) : null}
            {stories.length > 0 ? (
              <ul className="pl-cons-stories">
                {stories.map((story) => (
                  <li key={story.id}>
                    <Link href={`/projects/${story.id}`} className="pl-cons-story">
                      <span className="pl-cons-story-t">{story.title || "Untitled"}</span>
                      <b>{formatCount(story.words)}</b>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : (
          <p className="pl-cons-empty">
            {isToday
              ? streak > 0
                ? "Nothing yet today. A few words keep your streak going."
                : "Nothing yet today. A few words start a new streak."
              : "Nothing written this day."}
          </p>
        )}
      </div>
    </section>
  );
}
