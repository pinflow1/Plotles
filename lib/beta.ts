import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProjectRole, isOwner } from "@/lib/access";
import { foreignKey, withLazyTables } from "@/lib/lazy-tables";
import { ANONYMOUS_MODES, ANONYMOUS_OWNER_LABEL } from "@/lib/anonymous";
import { runsToText, type Block } from "@/lib/export/book";
import type { BetaFeedbackKind, BetaFeedbackOut } from "@/lib/beta-types";

// The beta-reading tables are created the first time they are needed (see
// lib/lazy-tables.ts). Every statement is safe to repeat, so tables added later
// are created the next time one is missing.
const CREATE_BETA_TABLES = [
  `CREATE TABLE IF NOT EXISTS "BetaRound" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "note" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BetaRound_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "BetaRound_projectId_number_key" ON "BetaRound"("projectId", "number")`,
  `CREATE TABLE IF NOT EXISTS "BetaChapter" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "wordCount" INTEGER NOT NULL DEFAULT 0,
    "content" TEXT NOT NULL,
    CONSTRAINT "BetaChapter_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "BetaChapter_roundId_idx" ON "BetaChapter"("roundId")`,
  `CREATE TABLE IF NOT EXISTS "BetaReader" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "userId" TEXT,
    "token" TEXT,
    "status" TEXT NOT NULL DEFAULT 'invited',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "joinedAt" TIMESTAMP(3),
    CONSTRAINT "BetaReader_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "BetaReader_token_key" ON "BetaReader"("token")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "BetaReader_projectId_userId_key" ON "BetaReader"("projectId", "userId")`,
  `CREATE TABLE IF NOT EXISTS "BetaFeedback" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "chapterId" TEXT,
    "authorId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "quote" TEXT,
    "blockIndex" INTEGER,
    "startOffset" INTEGER,
    "endOffset" INTEGER,
    "addressed" BOOLEAN NOT NULL DEFAULT false,
    "reply" TEXT,
    "repliedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BetaFeedback_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "BetaFeedback_roundId_idx" ON "BetaFeedback"("roundId")`,
  `CREATE INDEX IF NOT EXISTS "BetaFeedback_chapterId_idx" ON "BetaFeedback"("chapterId")`,
  `CREATE TABLE IF NOT EXISTS "BetaChapterRead" (
    "id" TEXT NOT NULL,
    "chapterId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BetaChapterRead_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "BetaChapterRead_chapterId_userId_key" ON "BetaChapterRead"("chapterId", "userId")`,
  foreignKey("BetaRound", "projectId", "Project"),
  foreignKey("BetaChapter", "roundId", "BetaRound"),
  foreignKey("BetaReader", "projectId", "Project"),
  foreignKey("BetaReader", "userId", "User"),
  foreignKey("BetaFeedback", "roundId", "BetaRound"),
  foreignKey("BetaFeedback", "chapterId", "BetaChapter"),
  foreignKey("BetaFeedback", "authorId", "User"),
  foreignKey("BetaChapterRead", "chapterId", "BetaChapter"),
  foreignKey("BetaChapterRead", "userId", "User"),
];

export function withBetaTables(run: () => Promise<NextResponse>): Promise<NextResponse> {
  return withLazyTables(CREATE_BETA_TABLES, run);
}

// Sending a story out, inviting readers and ending access are the owner's alone.
export async function requireOwner(userId: string, projectId: string): Promise<NextResponse | null> {
  const role = await getProjectRole(userId, projectId);
  if (!role) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (!isOwner(role)) return NextResponse.json({ error: "Only the story’s owner can do this." }, { status: 403 });
  return null;
}

export async function isActiveReader(userId: string, projectId: string): Promise<boolean> {
  const row = await prisma.betaReader.findUnique({
    where: { projectId_userId: { projectId, userId } },
    select: { status: true },
  });
  return row?.status === "active";
}

// An unguessable code for a private invite link. One person can use it.
export function newInviteToken(): string {
  return randomBytes(24).toString("base64url");
}

// What a reader may call the story's owner. On an anonymous story that is never the pen name.
export function ownerLabel(mode: string, penName: string | undefined): string {
  return ANONYMOUS_MODES.includes(mode) ? ANONYMOUS_OWNER_LABEL : (penName ?? "A writer");
}

export function countWords(blocks: Block[]): number {
  let words = 0;
  for (const b of blocks) {
    if (b.kind !== "text") continue;
    const text = runsToText(b.runs).trim();
    if (text) words += text.split(/\s+/).length;
  }
  return words;
}

// Feedback rows as the routes read them, and as screens receive them.
export const FEEDBACK_SELECT = {
  id: true,
  roundId: true,
  chapterId: true,
  kind: true,
  body: true,
  quote: true,
  blockIndex: true,
  startOffset: true,
  endOffset: true,
  addressed: true,
  reply: true,
  repliedAt: true,
  createdAt: true,
} as const;

type FeedbackRow = {
  id: string;
  roundId: string;
  chapterId: string | null;
  kind: string;
  body: string;
  quote: string | null;
  blockIndex: number | null;
  startOffset: number | null;
  endOffset: number | null;
  addressed: boolean;
  reply: string | null;
  repliedAt: Date | null;
  createdAt: Date;
};

export function toFeedbackOut(r: FeedbackRow): BetaFeedbackOut {
  return {
    ...r,
    kind: r.kind as BetaFeedbackKind,
    repliedAt: r.repliedAt ? r.repliedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  };
}
