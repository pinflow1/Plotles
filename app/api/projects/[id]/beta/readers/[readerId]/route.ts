import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { requireOwner, withBetaTables } from "@/lib/beta";

// End a reader's access, or take back an invitation or a link. A reader who is
// reading is kept on record as ended, so an old link can never let them back in
// by itself; anything else is simply removed.
export async function DELETE(_req: NextRequest, { params }: { params: { id: string; readerId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const denied = await requireOwner(userId, params.id);
  if (denied) return denied;

  return withBetaTables(async () => {
    const row = await prisma.betaReader.findFirst({
      where: { id: params.readerId, projectId: params.id },
      select: { status: true },
    });
    if (!row) return NextResponse.json({ error: "Not found." }, { status: 404 });
    if (row.status === "active") {
      await prisma.betaReader.update({ where: { id: params.readerId }, data: { status: "revoked", token: null } });
    } else {
      await prisma.betaReader.delete({ where: { id: params.readerId } });
    }
    return new NextResponse(null, { status: 204 });
  });
}
