import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { isActiveReader, withBetaTables } from "@/lib/beta";

// A reader marks a chapter read, or unmarks it.
export async function POST(req: NextRequest, { params }: { params: { projectId: string; chapterId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const data = await req.json().catch(() => null);
  if (typeof data?.read !== "boolean") return NextResponse.json({ error: "Nothing to change." }, { status: 400 });

  return withBetaTables(async () => {
    if (!(await isActiveReader(userId, params.projectId))) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    const chapter = await prisma.betaChapter.findFirst({
      where: { id: params.chapterId, round: { projectId: params.projectId } },
      select: { id: true },
    });
    if (!chapter) return NextResponse.json({ error: "Not found." }, { status: 404 });

    if (data.read) {
      await prisma.betaChapterRead.upsert({
        where: { chapterId_userId: { chapterId: chapter.id, userId } },
        create: { chapterId: chapter.id, userId },
        update: {},
      });
    } else {
      await prisma.betaChapterRead.deleteMany({ where: { chapterId: chapter.id, userId } });
    }
    return NextResponse.json({ ok: true });
  });
}
