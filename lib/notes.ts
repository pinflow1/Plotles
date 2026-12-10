import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ANONYMOUS_OWNER_LABEL, anonymousLabel } from "@/lib/anonymous";
import type { NoteOut } from "@/lib/note-types";

export const NOTE_SELECT = { id: true, body: true, quote: true, shared: true, createdAt: true, authorId: true } as const;

type NoteRow = { id: string; body: string; quote: string | null; shared: boolean; createdAt: Date; authorId: string };
type Viewer = { userId: string; projectId: string; isOwner: boolean; mode: string };

/**
 * Turns note rows into what this viewer may see. The writer's name follows the
 * same rules as the collaborators list (/api/projects/[id]/collaborators): on an
 * anonymous story a writer is only ever "Anonymous Writer NN", and on an
 * Anonymous Duo the owner is "Anonymous Author" to their partner. A writer who
 * has left the story shows as "Former collaborator", because their pen name
 * would give away who they were. No user id is ever sent.
 */
export async function toNoteOut(rows: NoteRow[], viewer: Viewer): Promise<NoteOut[]> {
  if (rows.length === 0) return [];
  const authorIds = Array.from(new Set(rows.map((r) => r.authorId)));
  const access = await prisma.projectAccess.findMany({
    where: { projectId: viewer.projectId, userId: { in: authorIds } },
    select: { userId: true, role: true, isAnonymous: true, anonymousNumber: true, user: { select: { penName: true } } },
  });
  const byUser = new Map(access.map((a) => [a.userId, a] as const));
  const hideOwner = !viewer.isOwner && viewer.mode === "anonymous_duo";

  return rows.map((r): NoteOut => {
    const mine = r.authorId === viewer.userId;
    const a = byUser.get(r.authorId);
    let author: string;
    if (mine) author = "You";
    else if (!a) author = "Former collaborator";
    else if (hideOwner && a.role === "owner") author = ANONYMOUS_OWNER_LABEL;
    else if (a.isAnonymous && a.role !== "owner") author = anonymousLabel(a.anonymousNumber);
    else author = a.user.penName;
    return {
      id: r.id,
      body: r.body,
      quote: r.quote,
      shared: r.shared,
      createdAt: r.createdAt.toISOString(),
      mine,
      author,
      canDelete: mine || (viewer.isOwner && r.shared),
    };
  });
}

/**
 * The notes table comes from a one-time database update (bootstrap-db-v10).
 * Until it has run, say so instead of failing with a bare server error.
 */
export function notesNotReady(err: unknown): NextResponse | null {
  const code = err && typeof err === "object" && "code" in err ? (err as { code?: string }).code : undefined;
  if (code === "P2021" || code === "P2022") {
    return NextResponse.json({ error: "Notes need a one-time database update first (bootstrap-db-v10)." }, { status: 503 });
  }
  return null;
}
