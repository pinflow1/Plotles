import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { withBetaTables } from "@/lib/beta";

// A reader deletes something they wrote. Only the writer of it can.
export async function DELETE(_req: NextRequest, { params }: { params: { feedbackId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  return withBetaTables(async () => {
    const row = await prisma.betaFeedback.findFirst({ where: { id: params.feedbackId, authorId: userId }, select: { id: true } });
    if (!row) return NextResponse.json({ error: "Not found." }, { status: 404 });
    await prisma.betaFeedback.delete({ where: { id: row.id } });
    return new NextResponse(null, { status: 204 });
  });
}
