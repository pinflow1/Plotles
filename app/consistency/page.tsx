import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { activeProfile, readSessionUserId } from "@/lib/auth";
import { computePace } from "@/lib/pace";
import { ConsistencyView } from "@/components/consistency/ConsistencyView";
import type { DayLog } from "@/lib/consistency";

export default async function ConsistencyPage() {
  const userId = await readSessionUserId();
  if (!userId) redirect("/login?next=/consistency");

  // A bit over a year back: the same window the dashboard's streak card draws from.
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 400);
  since.setUTCHours(0, 0, 0, 0);

  // The writer's own row carries the account check (suspendedAt, see activeProfile), so it is made in the
  // same batch as the page's queries instead of in a trip of its own ahead of them.
  const [logs, access, account] = await Promise.all([
    prisma.writingLog.findMany({
      where: { userId, date: { gte: since } },
      select: { date: true, words: true, project: { select: { id: true, title: true } } },
    }),
    prisma.projectAccess.findMany({
      where: { userId },
      orderBy: { project: { updatedAt: "desc" } },
      select: {
        role: true,
        project: { select: { id: true, goalWordCount: true, deadline: true, chapters: { select: { wordCount: true } } } },
      },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { suspendedAt: true } }),
  ]);
  if (!activeProfile(account)) redirect("/login?next=/consistency");

  // One entry per day: its net words (the same sum the dashboard's streak uses, so a day
  // whose deletions cancel out its writing doesn't count) and which stories the words went to.
  const byDay = new Map<string, DayLog>();
  for (const row of logs) {
    const date = row.date.toISOString().slice(0, 10);
    const day = byDay.get(date) ?? { date, words: 0, stories: [] };
    day.words += row.words;
    if (row.words > 0) day.stories.push({ id: row.project.id, title: row.project.title, words: row.words });
    byDay.set(date, day);
  }
  const days = Array.from(byDay.values())
    .filter((day) => day.words > 0)
    .map((day) => ({ ...day, stories: day.stories.sort((a, b) => b.words - a.words) }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));

  // Today's pace summed over every story that has a goal and a deadline: the same number the
  // dashboard colours its grid against.
  const dailyGoal = access.reduce((sum, a) => {
    const total = a.project.chapters.reduce((s, c) => s + c.wordCount, 0);
    return sum + (computePace(total, a.project.goalWordCount, a.project.deadline)?.dailyTarget ?? 0);
  }, 0);

  // "Write today" opens the story touched most recently that the writer can write in.
  const continueId = access.find((a) => a.role !== "view" && a.project.chapters.length > 0)?.project.id ?? null;

  return (
    <ConsistencyView
      days={days}
      serverToday={new Date().toISOString().slice(0, 10)}
      dailyGoal={dailyGoal}
      continueId={continueId}
    />
  );
}
