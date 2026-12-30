import { prisma } from "@/lib/prisma";
import { blockedWith } from "@/lib/blocks";

type Db = Pick<typeof prisma, "projectAccess" | "collaborationRequest">;

/**
 * Why a story's collaboration style can't be changed right now, or null when it
 * can. It can change only while the owner is alone in the story with no open
 * invites or join requests: once someone has joined, or could join, the style
 * is part of what they agreed to. Requests to or from a writer the owner has
 * blocked don't count, because the owner can't see them to answer them.
 */
export async function styleChangeBlocker(db: Db, projectId: string, ownerId: string): Promise<string | null> {
  const [others, pending, hidden] = await Promise.all([
    db.projectAccess.count({ where: { projectId, userId: { not: ownerId } } }),
    db.collaborationRequest.findMany({
      where: { projectId, status: "pending" },
      select: { initiatorId: true, recipientId: true },
    }),
    blockedWith(ownerId),
  ]);
  if (others > 0) return "Someone has already joined this story, so how it is written can’t be changed.";
  const open = pending.filter((r) => !hidden.includes(r.initiatorId === ownerId ? r.recipientId : r.initiatorId));
  if (open.length > 0) return "Answer or cancel your invites and join requests first, then change the style.";
  return null;
}
