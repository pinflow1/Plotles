import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { requireOwner, withBetaTables } from "@/lib/beta";
import type { BetaOverview, BetaReaderStatus } from "@/lib/beta-types";

// Everything on the owner's beta-reading screen: the story's chapters to
// choose from, the rounds already sent (with how much feedback each has), and
// the readers.
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const denied = await requireOwner(userId, params.id);
  if (denied) return denied;

  const chapters = await prisma.chapter.findMany({
    where: { projectId: params.id },
    orderBy: { orderIndex: "asc" },
    select: { id: true, title: true, wordCount: true },
  });

  return withBetaTables(async () => {
    const [rounds, readers, counts] = await Promise.all([
      prisma.betaRound.findMany({
        where: { projectId: params.id },
        orderBy: { number: "desc" },
        select: {
          id: true,
          number: true,
          note: true,
          createdAt: true,
          chapters: { orderBy: { orderIndex: "asc" }, select: { id: true, title: true, wordCount: true } },
        },
      }),
      prisma.betaReader.findMany({
        where: { projectId: params.id },
        orderBy: { createdAt: "desc" },
        select: { id: true, status: true, token: true, createdAt: true, joinedAt: true, user: { select: { penName: true } } },
      }),
      prisma.betaFeedback.groupBy({
        by: ["roundId", "addressed"],
        where: { round: { projectId: params.id } },
        _count: { _all: true },
      }),
    ]);

    const tally = new Map<string, { total: number; open: number }>();
    for (const c of counts) {
      const t = tally.get(c.roundId) ?? { total: 0, open: 0 };
      t.total += c._count._all;
      if (!c.addressed) t.open += c._count._all;
      tally.set(c.roundId, t);
    }

    const overview: BetaOverview = {
      chapters,
      rounds: rounds.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
        feedback: tally.get(r.id) ?? { total: 0, open: 0 },
      })),
      readers: readers.map((r) => ({
        id: r.id,
        status: r.status as BetaReaderStatus,
        penName: r.user?.penName ?? null,
        token: r.status === "link" ? r.token : null,
        createdAt: r.createdAt.toISOString(),
        joinedAt: r.joinedAt ? r.joinedAt.toISOString() : null,
      })),
    };
    return NextResponse.json(overview);
  });
}
