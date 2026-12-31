import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { FEEDBACK_SELECT, requireOwner, toFeedbackOut, withBetaTables } from "@/lib/beta";
import type { BetaRoundFeedbackOut } from "@/lib/beta-types";

// One round, with everything readers said about it and how far they have got.
export async function GET(_req: NextRequest, { params }: { params: { id: string; roundId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const denied = await requireOwner(userId, params.id);
  if (denied) return denied;

  return withBetaTables(async () => {
    const round = await prisma.betaRound.findFirst({
      where: { id: params.roundId, projectId: params.id },
      select: {
        id: true,
        number: true,
        note: true,
        createdAt: true,
        chapters: { orderBy: { orderIndex: "asc" }, select: { id: true, title: true } },
      },
    });
    if (!round) return NextResponse.json({ error: "Not found." }, { status: 404 });

    const [reads, readerCount, rows] = await Promise.all([
      prisma.betaChapterRead.groupBy({
        by: ["chapterId"],
        where: { chapter: { roundId: round.id } },
        _count: { _all: true },
      }),
      prisma.betaReader.count({ where: { projectId: params.id, status: "active" } }),
      prisma.betaFeedback.findMany({
        where: { roundId: round.id },
        orderBy: { createdAt: "asc" },
        select: { ...FEEDBACK_SELECT, author: { select: { penName: true } } },
      }),
    ]);

    const readCounts = new Map(reads.map((r) => [r.chapterId, r._count._all] as const));
    const out: BetaRoundFeedbackOut = {
      round: { id: round.id, number: round.number, note: round.note, createdAt: round.createdAt.toISOString() },
      chapters: round.chapters.map((c) => ({ id: c.id, title: c.title, readCount: readCounts.get(c.id) ?? 0 })),
      readerCount,
      feedback: rows.map(({ author, ...r }) => ({ ...toFeedbackOut(r), reader: author.penName })),
    };
    return NextResponse.json(out);
  });
}
