import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { FEEDBACK_SELECT, isActiveReader, toFeedbackOut, withBetaTables } from "@/lib/beta";

// One frozen chapter, for an active reader of that story, with whether they
// have marked it read and what they have said about it so far.
export async function GET(_req: NextRequest, { params }: { params: { projectId: string; chapterId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  return withBetaTables(async () => {
    if (!(await isActiveReader(userId, params.projectId))) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    const chapter = await prisma.betaChapter.findFirst({
      where: { id: params.chapterId, round: { projectId: params.projectId } },
      select: { title: true, content: true },
    });
    if (!chapter) return NextResponse.json({ error: "Not found." }, { status: 404 });

    const [read, rows] = await Promise.all([
      prisma.betaChapterRead.findUnique({
        where: { chapterId_userId: { chapterId: params.chapterId, userId } },
        select: { id: true },
      }),
      prisma.betaFeedback.findMany({
        where: { chapterId: params.chapterId, authorId: userId },
        orderBy: { createdAt: "asc" },
        select: FEEDBACK_SELECT,
      }),
    ]);

    let blocks: unknown = [];
    try {
      blocks = JSON.parse(chapter.content);
    } catch {
      blocks = [];
    }
    return NextResponse.json({ title: chapter.title, blocks, read: !!read, feedback: rows.map(toFeedbackOut) });
  });
}
