import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { activeProfile, readSessionUserId } from "@/lib/auth";
import { blockedWith } from "@/lib/blocks";

// How many pending requests are waiting on the signed-in user to respond —
// invites sent to them, plus writers asking to join their stories. Just a
// number, for the badges in the menu and on Collaborate → Requests.
export async function GET(_req: NextRequest) {
  const userId = await readSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  // The account check (see activeProfile) and the blocked-writers lookup go out together, not one
  // after the other. Nothing is counted for an account that is suspended or gone.
  const [account, hidden] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { suspendedAt: true } }),
    blockedWith(userId),
  ]);
  if (!activeProfile(account)) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const waiting = await prisma.collaborationRequest.count({
    where: { recipientId: userId, status: "pending", initiatorId: { notIn: hidden } },
  });
  return NextResponse.json({ waiting });
}
