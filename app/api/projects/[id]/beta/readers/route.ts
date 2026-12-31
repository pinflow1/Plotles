import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { blockedWith } from "@/lib/blocks";
import { newInviteToken, requireOwner, withBetaTables } from "@/lib/beta";
import { BETA_READERS_MAX, type BetaReaderOut } from "@/lib/beta-types";

// Invite a reader: a writer chosen by name, or a private link that one person
// can use. Beta readers are not collaborators: they can read what is sent and
// nothing else.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const denied = await requireOwner(userId, params.id);
  if (denied) return denied;

  const data = await req.json().catch(() => null);
  const targetId = typeof data?.userId === "string" ? data.userId : "";
  const wantsLink = data?.link === true;
  if (!targetId && !wantsLink) {
    return NextResponse.json({ error: "Choose a writer to invite, or make a private link." }, { status: 400 });
  }
  if (targetId && targetId === userId) return NextResponse.json({ error: "You can’t invite yourself." }, { status: 400 });

  return withBetaTables(async () => {
    const open = await prisma.betaReader.count({
      where: { projectId: params.id, status: { in: ["link", "invited", "active"] } },
    });
    if (open >= BETA_READERS_MAX) {
      return NextResponse.json(
        { error: `You can have up to ${BETA_READERS_MAX} readers and open links at a time. Remove one first.` },
        { status: 400 }
      );
    }

    if (wantsLink) {
      const row = await prisma.betaReader.create({
        data: { projectId: params.id, token: newInviteToken(), status: "link" },
        select: { id: true, token: true, createdAt: true },
      });
      const reader: BetaReaderOut = {
        id: row.id,
        status: "link",
        penName: null,
        token: row.token,
        createdAt: row.createdAt.toISOString(),
        joinedAt: null,
      };
      return NextResponse.json({ reader }, { status: 201 });
    }

    const [target, hidden, onStory, existing] = await Promise.all([
      prisma.user.findUnique({ where: { id: targetId }, select: { penName: true, suspendedAt: true } }),
      blockedWith(userId),
      prisma.projectAccess.findUnique({ where: { projectId_userId: { projectId: params.id, userId: targetId } }, select: { id: true } }),
      prisma.betaReader.findUnique({ where: { projectId_userId: { projectId: params.id, userId: targetId } }, select: { id: true, status: true } }),
    ]);
    if (!target || target.suspendedAt || hidden.includes(targetId)) {
      return NextResponse.json({ error: "That writer isn’t available." }, { status: 404 });
    }
    if (onStory) return NextResponse.json({ error: "They’re already writing on this story." }, { status: 400 });
    if (existing && (existing.status === "invited" || existing.status === "active")) {
      return NextResponse.json({ error: "They’re already invited." }, { status: 400 });
    }

    // Someone who declined, or whose access ended, can be asked again: the owner's call.
    const row = existing
      ? await prisma.betaReader.update({
          where: { id: existing.id },
          data: { status: "invited", joinedAt: null },
          select: { id: true, createdAt: true },
        })
      : await prisma.betaReader.create({
          data: { projectId: params.id, userId: targetId, status: "invited" },
          select: { id: true, createdAt: true },
        });
    const reader: BetaReaderOut = {
      id: row.id,
      status: "invited",
      penName: target.penName,
      token: null,
      createdAt: row.createdAt.toISOString(),
      joinedAt: null,
    };
    return NextResponse.json({ reader }, { status: 201 });
  });
}
