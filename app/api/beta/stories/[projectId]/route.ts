import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { isActiveReader, ownerLabel, withBetaTables } from "@/lib/beta";
import type { BetaStoryOut } from "@/lib/beta-types";

// A story as an active reader sees it: the rounds sent to them and each
// round's chapters (the text itself is fetched one chapter at a time).
export async function GET(_req: NextRequest, { params }: { params: { projectId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  return withBetaTables(async () => {
    if (!(await isActiveReader(userId, params.projectId))) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    const project = await prisma.project.findUnique({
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
    });
    if (!project) return NextResponse.json({ error: "Not found." }, { status: 404 });

    const story: BetaStoryOut = {
      title: project.title,
      owner: ownerLabel(project.collaborationMode, project.access[0]?.user.penName),
      rounds: project.betaRounds.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    };
    return NextResponse.json(story);
  });
}
