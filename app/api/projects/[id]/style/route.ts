import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { getProjectRole, isOwner } from "@/lib/access";
import { MODES, maxParticipantsFor } from "@/lib/collaboration-modes";
import { styleChangeBlocker } from "@/lib/style-change";

// Change how a story is written (alone, duo, public and so on). Owner only,
// and only while nobody else has joined and no invites or join requests are
// open (see lib/style-change.ts).
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const role = await getProjectRole(userId, params.id);
  if (!role) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (!isOwner(role)) {
    return NextResponse.json({ error: "Only the story’s owner can change how it is written." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const mode = MODES.find((m) => m === body?.collaborationMode);
  if (!mode) return NextResponse.json({ error: "Choose a writing style." }, { status: 400 });
  const maxParticipants = maxParticipantsFor(mode, body?.maxParticipants);

  try {
    // Checked and changed together, so someone joining in between can't slip past.
    const result = await prisma.$transaction(async (tx) => {
      const blocked = await styleChangeBlocker(tx, params.id, userId);
      if (blocked) return { blocked };
      const project = await tx.project.update({
        where: { id: params.id },
        data: { collaborationMode: mode, maxParticipants },
        select: { collaborationMode: true, maxParticipants: true },
      });
      return { project };
    });
    if ("blocked" in result) return NextResponse.json({ error: result.blocked }, { status: 409 });
    return NextResponse.json({ style: result.project });
  } catch (err) {
    console.error(`PATCH /api/projects/${params.id}/style failed:`, err);
    return NextResponse.json({ error: "Couldn’t save that. Please try again." }, { status: 500 });
  }
}
