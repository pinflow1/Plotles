import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { withBetaTables } from "@/lib/beta";

// A reader answers an invitation, or stops reading. Only the invited person can.
export async function PATCH(req: NextRequest, { params }: { params: { readerId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const data = await req.json().catch(() => null);
  if (typeof data?.accept !== "boolean") return NextResponse.json({ error: "Nothing to change." }, { status: 400 });

  return withBetaTables(async () => {
    const row = await prisma.betaReader.findFirst({ where: { id: params.readerId, userId }, select: { status: true } });
    if (!row) return NextResponse.json({ error: "Not found." }, { status: 404 });

    if (data.accept) {
      if (row.status === "invited") {
        await prisma.betaReader.update({ where: { id: params.readerId }, data: { status: "active", joinedAt: new Date() } });
      } else if (row.status !== "active") {
        return NextResponse.json({ error: "This invitation is no longer open." }, { status: 403 });
      }
    } else if (row.status === "invited" || row.status === "active") {
      await prisma.betaReader.update({ where: { id: params.readerId }, data: { status: "declined" } });
    }
    return NextResponse.json({ ok: true });
  });
}
