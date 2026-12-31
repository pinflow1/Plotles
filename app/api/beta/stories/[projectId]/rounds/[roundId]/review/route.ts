import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { FEEDBACK_SELECT, isActiveReader, toFeedbackOut, withBetaTables } from "@/lib/beta";
import { BETA_FEEDBACK_MAX } from "@/lib/beta-types";

// A reader's overall review of a round. One per reader per round: sending
// again replaces the words.
export async function POST(req: NextRequest, { params }: { params: { projectId: string; roundId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const data = await req.json().catch(() => null);
  const body = typeof data?.body === "string" ? data.body.trim() : "";
  if (!body) return NextResponse.json({ error: "Write something first." }, { status: 400 });
  if (body.length > BETA_FEEDBACK_MAX) {
    return NextResponse.json({ error: `A review can be up to ${BETA_FEEDBACK_MAX.toLocaleString()} characters.` }, { status: 400 });
  }

  return withBetaTables(async () => {
    if (!(await isActiveReader(userId, params.projectId))) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    const round = await prisma.betaRound.findFirst({
      where: { id: params.roundId, projectId: params.projectId },
      select: { id: true },
    });
    if (!round) return NextResponse.json({ error: "Not found." }, { status: 404 });

    const existing = await prisma.betaFeedback.findFirst({
      where: { roundId: round.id, authorId: userId, kind: "review" },
      select: { id: true },
    });
    const row = existing
      ? await prisma.betaFeedback.update({ where: { id: existing.id }, data: { body }, select: FEEDBACK_SELECT })
      : await prisma.betaFeedback.create({
          data: { roundId: round.id, authorId: userId, kind: "review", body },
          select: FEEDBACK_SELECT,
        });
    return NextResponse.json({ feedback: toFeedbackOut(row) });
  });
}
