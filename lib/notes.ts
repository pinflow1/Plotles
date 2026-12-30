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

// The notes table is created the first time it is needed, so there is no
// separate database update to run. Every statement is safe to repeat.
function fk(column: string, ref: string) {
  return `DO $$ BEGIN
    ALTER TABLE "Note" ADD CONSTRAINT "Note_${column}_fkey" FOREIGN KEY ("${column}") REFERENCES "${ref}"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  EXCEPTION WHEN duplicate_object THEN NULL; END $$`;
}

const CREATE_NOTE_TABLE = [
  `CREATE TABLE IF NOT EXISTS "Note" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "chapterId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "quote" TEXT,
    "shared" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "Note_chapterId_shared_idx" ON "Note"("chapterId", "shared")`,
  `CREATE INDEX IF NOT EXISTS "Note_authorId_idx" ON "Note"("authorId")`,
  fk("projectId", "Project"),
  fk("chapterId", "Chapter"),
  fk("authorId", "User"),
];

function tableMissing(err: unknown): boolean {
  return !!err && typeof err === "object" && "code" in err && (err as { code?: string }).code === "P2021";
}

/**
 * Runs a notes request. If it fails because the notes table does not exist yet,
 * the table is created and the request runs once more. Callers have already
 * checked who is asking, so only a signed-in member of a story can ever set
 * this off, and nothing was written by the attempt that failed.
 */
export async function withNotesTable(run: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await run();
  } catch (err) {
    if (!tableMissing(err)) throw err;
  }
  try {
    for (const sql of CREATE_NOTE_TABLE) await prisma.$executeRawUnsafe(sql);
  } catch (err) {
    const why = err instanceof Error ? err.message : "unknown error";
    return NextResponse.json({ error: `Notes could not be set up yet: ${why}` }, { status: 503 });
  }
  return run();
}
