import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { blockedWith } from "@/lib/blocks";
import { toNoteOut } from "@/lib/notes";
import type { NextUpOut } from "@/lib/next-up-types";

// "Next up": the one line a writer leaves on a chapter for the next sitting.
// Each writer has at most one line per chapter. It is private to them unless
// they share it with the story's collaborators, which turns it into a handoff
// for whoever writes next. It sits beside the manuscript: nothing here touches
// the chapter text, exports or word counts.
//
// Writers' names, anonymous-story labels and blocks follow the same rules as
// Notes (see lib/notes.ts), so that code is reused for them.

type Row = { id: string; body: string; shared: boolean; updatedAt: Date; authorId: string };

type Viewer = { userId: string; projectId: string; isOwner: boolean; mode: string };

/** The viewer's own line on a chapter, and the lines others shared there. */
export async function readNextUp(
  a: Viewer & { chapterId: string }
): Promise<{ mine: NextUpOut | null; others: NextUpOut[] }> {
  const hidden = await blockedWith(a.userId);
  const notBlocked = hidden.length > 0 ? Prisma.sql`AND "authorId" NOT IN (${Prisma.join(hidden)})` : Prisma.empty;
  const rows = await prisma.$queryRaw<Row[]>`
    SELECT "id", "body", "shared", "updatedAt", "authorId"
    FROM "NextUp"
    WHERE "chapterId" = ${a.chapterId}
      AND ("authorId" = ${a.userId} OR ("shared" = true ${notBlocked}))
    ORDER BY "updatedAt" DESC
    LIMIT 20`;

  const named = await toNoteOut(
    rows.map((r) => ({ id: r.id, body: r.body, quote: null, shared: r.shared, createdAt: r.updatedAt, authorId: r.authorId })),
    { userId: a.userId, projectId: a.projectId, isOwner: a.isOwner, mode: a.mode }
  );
  const lines: NextUpOut[] = named.map((n) => ({
    id: n.id,
    body: n.body,
    shared: n.shared,
    updatedAt: n.createdAt,
    mine: n.mine,
    author: n.author,
  }));
  return { mine: lines.find((l) => l.mine) ?? null, others: lines.filter((l) => !l.mine) };
}

/** Saves the writer's line on a chapter, replacing the one they had. */
export async function saveNextUp(a: {
  userId: string;
  projectId: string;
  chapterId: string;
  body: string;
  shared: boolean;
}): Promise<void> {
  const now = new Date();
  await prisma.$executeRaw`
    INSERT INTO "NextUp" ("id", "projectId", "chapterId", "authorId", "body", "shared", "createdAt", "updatedAt")
    VALUES (${randomUUID()}, ${a.projectId}, ${a.chapterId}, ${a.userId}, ${a.body}, ${a.shared}, ${now}, ${now})
    ON CONFLICT ("chapterId", "authorId")
    DO UPDATE SET "body" = EXCLUDED."body", "shared" = EXCLUDED."shared", "updatedAt" = EXCLUDED."updatedAt"`;
}

/** Removes the writer's line on a chapter, if they have one. */
export async function clearNextUp(a: { userId: string; chapterId: string }): Promise<void> {
  await prisma.$executeRaw`DELETE FROM "NextUp" WHERE "chapterId" = ${a.chapterId} AND "authorId" = ${a.userId}`;
}

// The table is created the first time it is needed, so there is no separate
// database update to run. Every statement is safe to repeat. Lines go when
// their chapter, story or writer does.
function fk(column: string, ref: string) {
  return `DO $$ BEGIN
    ALTER TABLE "NextUp" ADD CONSTRAINT "NextUp_${column}_fkey" FOREIGN KEY ("${column}") REFERENCES "${ref}"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  EXCEPTION WHEN duplicate_object THEN NULL; END $$`;
}

const CREATE_NEXT_UP_TABLE = [
  `CREATE TABLE IF NOT EXISTS "NextUp" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "chapterId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "shared" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NextUp_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "NextUp_chapterId_authorId_key" ON "NextUp"("chapterId", "authorId")`,
  `CREATE INDEX IF NOT EXISTS "NextUp_projectId_idx" ON "NextUp"("projectId")`,
  fk("projectId", "Project"),
  fk("chapterId", "Chapter"),
  fk("authorId", "User"),
];

function tableMissing(err: unknown): boolean {
  const e = err as { message?: string; meta?: { code?: string; message?: string } } | null;
  const text = `${e?.message ?? ""} ${e?.meta?.message ?? ""}`;
  return e?.meta?.code === "42P01" || text.includes("42P01") || /relation "NextUp" does not exist/.test(text);
}

/**
 * Runs a next-up request. If it fails because the table does not exist yet, the
 * table is created and the request runs once more. Callers have already checked
 * who is asking, and nothing was written by the attempt that failed.
 */
export async function withNextUpTable<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    if (!tableMissing(err)) throw err;
  }
  for (const sql of CREATE_NEXT_UP_TABLE) await prisma.$executeRawUnsafe(sql);
  return run();
}
