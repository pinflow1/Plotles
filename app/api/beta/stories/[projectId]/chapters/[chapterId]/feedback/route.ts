import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { FEEDBACK_SELECT, isActiveReader, toFeedbackOut, withBetaTables } from "@/lib/beta";
import { BETA_FEEDBACK_MAX, BETA_FEEDBACK_PER_CHAPTER_MAX, BETA_QUOTE_MAX } from "@/lib/beta-types";

// A reader comments on a highlighted passage, or leaves general feedback on a
// chapter. It belongs to the round the chapter was sent in.
export async function POST(req: NextRequest, { params }: { params: { projectId: string; chapterId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const data = await req.json().catch(() => null);
  const kind = data?.kind === "comment" || data?.kind === "chapter" ? (data.kind as "comment" | "chapter") : null;
  const body = typeof data?.body === "string" ? data.body.trim() : "";
  if (!kind) return NextResponse.json({ error: "Nothing to save." }, { status: 400 });
  if (!body) return NextResponse.json({ error: "Write something first." }, { status: 400 });
  if (body.length > BETA_FEEDBACK_MAX) {
    return NextResponse.json({ error: `Feedback can be up to ${BETA_FEEDBACK_MAX.toLocaleString()} characters.` }, { status: 400 });
  }

  let quote: string | null = null;
  let blockIndex: number | null = null;
  let startOffset: number | null = null;
  let endOffset: number | null = null;
  if (kind === "comment") {
    const text = typeof data.quote === "string" ? data.quote.trim() : "";
    const { blockIndex: b, startOffset: s, endOffset: e } = data;
    const valid = Number.isInteger(b) && Number.isInteger(s) && Number.isInteger(e) && b >= 0 && s >= 0 && e > s && e < 10_000_000;
    if (!text || !valid) return NextResponse.json({ error: "Select some text to comment on." }, { status: 400 });
    quote = text.slice(0, BETA_QUOTE_MAX);
    blockIndex = b;
    startOffset = s;
    endOffset = e;
  }

  return withBetaTables(async () => {
    if (!(await isActiveReader(userId, params.projectId))) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    const chapter = await prisma.betaChapter.findFirst({
      where: { id: params.chapterId, round: { projectId: params.projectId } },
      select: { id: true, roundId: true },
    });
    if (!chapter) return NextResponse.json({ error: "Not found." }, { status: 404 });

    const count = await prisma.betaFeedback.count({ where: { chapterId: chapter.id, authorId: userId } });
    if (count >= BETA_FEEDBACK_PER_CHAPTER_MAX) {
      return NextResponse.json({ error: "That is a lot of feedback on one chapter. Delete some first." }, { status: 400 });
    }
    const row = await prisma.betaFeedback.create({
      data: { roundId: chapter.roundId, chapterId: chapter.id, authorId: userId, kind, body, quote, blockIndex, startOffset, endOffset },
      select: FEEDBACK_SELECT,
    });
    return NextResponse.json({ feedback: toFeedbackOut(row) }, { status: 201 });
  });
}
