import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { countWords, requireOwner, withBetaTables } from "@/lib/beta";
import { BETA_NOTE_MAX, BETA_ROUNDS_MAX } from "@/lib/beta-types";
import type { Book } from "@/lib/export/book";
import { ExportError, loadBook } from "@/lib/export/load-book";

// Send chapters out for beta reading: a frozen copy of what is written right
// now. Changing the story afterwards never changes what readers were sent.
// Sending again makes the next round.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const denied = await requireOwner(userId, params.id);
  if (denied) return denied;

  const data = await req.json().catch(() => null);
  const ids: string[] = Array.isArray(data?.chapterIds)
    ? data.chapterIds.filter((x: unknown): x is string => typeof x === "string")
    : [];
  const note = typeof data?.note === "string" && data.note.trim() ? data.note.trim().slice(0, BETA_NOTE_MAX) : null;
  if (ids.length === 0) return NextResponse.json({ error: "Choose at least one chapter." }, { status: 400 });

  // The chapters' text lives in the collaboration server; this is the same
  // reader the export uses. Chapters with nothing in them are left out.
  let book: Book;
  try {
    book = await loadBook(params.id, userId);
  } catch (err) {
    if (err instanceof ExportError) {
      const message = err.status === 422 ? "There is nothing to send yet. Write something first." : err.message;
      return NextResponse.json({ error: message }, { status: err.status });
    }
    throw err;
  }
  const picked = book.chapters.filter((c) => ids.includes(c.id));
  if (picked.length === 0) {
    return NextResponse.json({ error: "None of those chapters have any text yet." }, { status: 422 });
  }

  return withBetaTables(async () => {
    const count = await prisma.betaRound.count({ where: { projectId: params.id } });
    if (count >= BETA_ROUNDS_MAX) {
      return NextResponse.json({ error: `A story can be sent out up to ${BETA_ROUNDS_MAX} times.` }, { status: 400 });
    }
    const last = await prisma.betaRound.findFirst({
      where: { projectId: params.id },
      orderBy: { number: "desc" },
      select: { number: true },
    });
    const round = await prisma.betaRound.create({
      data: {
        projectId: params.id,
        number: (last?.number ?? 0) + 1,
        note,
        createdById: userId,
        chapters: {
          create: picked.map((c, i) => ({
            title: c.title,
            orderIndex: i,
            wordCount: countWords(c.blocks),
            content: JSON.stringify(c.blocks),
          })),
        },
      },
      select: {
        id: true,
        number: true,
        note: true,
        createdAt: true,
        chapters: { orderBy: { orderIndex: "asc" }, select: { id: true, title: true, wordCount: true } },
      },
    });
    return NextResponse.json({ round: { ...round, createdAt: round.createdAt.toISOString() } }, { status: 201 });
  });
}
