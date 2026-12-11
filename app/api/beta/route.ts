import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { ownerLabel, withBetaTables } from "@/lib/beta";
import type { BetaInvitationOut, BetaReadingOut } from "@/lib/beta-types";

// What a reader has been asked to read, and what they are reading.
export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  return withBetaTables(async () => {
    const rows = await prisma.betaReader.findMany({
      where: { userId, status: { in: ["invited", "active"] } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        createdAt: true,
        project: {
          select: {
            id: true,
            title: true,
            collaborationMode: true,
            access: { where: { role: "owner" }, select: { user: { select: { penName: true } } } },
            betaRounds: { orderBy: { number: "desc" }, select: { number: true } },
          },
        },
      },
    });

    const invitations: BetaInvitationOut[] = [];
    const readings: BetaReadingOut[] = [];
    for (const r of rows) {
      const owner = ownerLabel(r.project.collaborationMode, r.project.access[0]?.user.penName);
      if (r.status === "invited") {
        invitations.push({ readerId: r.id, title: r.project.title, owner, invitedAt: r.createdAt.toISOString() });
      } else {
        readings.push({
          readerId: r.id,
          projectId: r.project.id,
          title: r.project.title,
          owner,
          rounds: r.project.betaRounds.length,
          latestRound: r.project.betaRounds[0]?.number ?? null,
        });
      }
    }
    return NextResponse.json({ invitations, readings });
  });
}
