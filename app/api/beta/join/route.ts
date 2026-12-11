import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { getProjectRole } from "@/lib/access";
import { blockedWith } from "@/lib/blocks";
import { withBetaTables } from "@/lib/beta";

// Someone opens a private link and accepts. The link works once: it becomes
// that person's place as a reader.
export async function POST(req: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const data = await req.json().catch(() => null);
  const token = typeof data?.token === "string" ? data.token : "";
  const invalid = () => NextResponse.json({ error: "That link is no longer valid." }, { status: 404 });
  if (!token) return invalid();

  return withBetaTables(async () => {
    const link = await prisma.betaReader.findUnique({ where: { token }, select: { id: true, projectId: true, status: true } });
    if (!link || link.status !== "link") return invalid();

    const [role, owner, hidden, mine] = await Promise.all([
      getProjectRole(userId, link.projectId),
      prisma.projectAccess.findFirst({ where: { projectId: link.projectId, role: "owner" }, select: { userId: true } }),
      blockedWith(userId),
      prisma.betaReader.findUnique({
        where: { projectId_userId: { projectId: link.projectId, userId } },
        select: { id: true, status: true },
      }),
    ]);
    if (owner && hidden.includes(owner.userId)) return invalid();
    if (role) return NextResponse.json({ error: "You are already writing on this story." }, { status: 400 });
    if (mine?.status === "revoked") {
      return NextResponse.json({ error: "The writer has ended your access to this story." }, { status: 403 });
    }

    if (!mine) {
      await prisma.betaReader.update({
        where: { id: link.id },
        data: { userId, status: "active", joinedAt: new Date(), token: null },
      });
    } else {
      // They already have a place on this story (an invitation, say): use it and retire the link.
      await prisma.$transaction([
        prisma.betaReader.update({
          where: { id: mine.id },
          data: { status: "active", joinedAt: mine.status === "active" ? undefined : new Date() },
        }),
        prisma.betaReader.delete({ where: { id: link.id } }),
      ]);
    }
    return NextResponse.json({ projectId: link.projectId });
  });
}
