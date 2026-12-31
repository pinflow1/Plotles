import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { FEEDBACK_SELECT, isActiveReader, ownerLabel, toFeedbackOut, withBetaTables } from "@/lib/beta";
import type { BetaStoryOut } from "@/lib/beta-types";

// A story as an active reader sees it: the rounds sent to them, each round's
// chapters (with which ones they have read) and their own overall review. The
// text itself is fetched one chapter at a time.
export async function GET(_req: NextRequest, { params }: { params: { projectId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  return withBetaTables(async () => {
    if (!(await isActiveReader(userId, params.projectId))) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    const [project, reads, reviews] = await Promise.all([
      prisma.project.findUnique({
        where: { id: params.projectId },
        select: {
          title: true,
          collaborationMode: true,
          access: { where: { role: "owner" }, select: { user: { select: { penName: true } } } },
          betaRounds: {
            orderBy: { number: "desc" },
            select: {
              id: true,
              number: true,
              note: true,
              createdAt: true,
              chapters: { orderBy: { orderIndex: "asc" }, select: { id: true, title: true, wordCount: true } },
            },
          },
        },
      }),
      prisma.betaChapterRead.findMany({
        where: { userId, chapter: { round: { projectId: params.projectId } } },
        select: { chapterId: true },
      }),
      prisma.betaFeedback.findMany({
        where: { authorId: userId, kind: "review", round: { projectId: params.projectId } },
        select: FEEDBACK_SELECT,
      }),
    ]);
    if (!project) return NextResponse.json({ error: "Not found." }, { status: 404 });

    const readIds = new Set(reads.map((r) => r.chapterId));
    const reviewByRound = new Map(reviews.map((r) => [r.roundId, toFeedbackOut(r)] as const));
    const story: BetaStoryOut = {
      title: project.title,
      owner: ownerLabel(project.collaborationMode, project.access[0]?.user.penName),
      rounds: project.betaRounds.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
        chapters: r.chapters.map((c) => ({ ...c, read: readIds.has(c.id) })),
        review: reviewByRound.get(r.id) ?? null,
      })),
    };
    return NextResponse.json(story);
  });
}
