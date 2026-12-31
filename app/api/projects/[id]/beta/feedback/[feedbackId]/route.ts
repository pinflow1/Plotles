import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { FEEDBACK_SELECT, requireOwner, toFeedbackOut, withBetaTables } from "@/lib/beta";
import { BETA_REPLY_MAX } from "@/lib/beta-types";

// The owner answers a piece of feedback, and marks it addressed (or open again).
export async function PATCH(req: NextRequest, { params }: { params: { id: string; feedbackId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const denied = await requireOwner(userId, params.id);
  if (denied) return denied;

  const data = await req.json().catch(() => null);
  const update: { reply?: string | null; repliedAt?: Date | null; addressed?: boolean } = {};
  if (typeof data?.addressed === "boolean") update.addressed = data.addressed;
  if (typeof data?.reply === "string") {
    const reply = data.reply.trim().slice(0, BETA_REPLY_MAX);
    update.reply = reply || null;
    update.repliedAt = reply ? new Date() : null;
  }
  if (Object.keys(update).length === 0) return NextResponse.json({ error: "Nothing to change." }, { status: 400 });

  return withBetaTables(async () => {
    const row = await prisma.betaFeedback.findFirst({
      where: { id: params.feedbackId, round: { projectId: params.id } },
      select: { id: true },
    });
    if (!row) return NextResponse.json({ error: "Not found." }, { status: 404 });
    const saved = await prisma.betaFeedback.update({ where: { id: row.id }, data: update, select: FEEDBACK_SELECT });
    return NextResponse.json({ feedback: toFeedbackOut(saved) });
  });
}
