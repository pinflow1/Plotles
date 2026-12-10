import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { canEdit, getProjectRole, isOwner } from "@/lib/access";
import { blockedWith } from "@/lib/blocks";
import { NOTE_SELECT, notesNotReady, toNoteOut } from "@/lib/notes";
import { NOTE_BODY_MAX, NOTE_QUOTE_MAX, NOTES_PER_CHAPTER_MAX } from "@/lib/note-types";

// Notes on a chapter. A note is private to its writer unless they share it,
// and only owners and editors can share. Notes sit beside the manuscript, so
// nothing here touches the chapter text, exports or word counts.

function chapterInProject(chapterId: string, projectId: string) {
  if (!chapterId) return null;
  return prisma.chapter.findFirst({ where: { id: chapterId, projectId }, select: { id: true } });
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const role = await getProjectRole(userId, params.id);
  if (!role) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const chapterId = req.nextUrl.searchParams.get("chapterId") ?? "";
  if (!(await chapterInProject(chapterId, params.id))) {
    return NextResponse.json({ error: "Chapter not found." }, { status: 404 });
  }

  try {
    const [project, hidden] = await Promise.all([
      prisma.project.findUnique({ where: { id: params.id }, select: { collaborationMode: true } }),
      blockedWith(userId),
    ]);
    // Your own notes always show. Another writer's shared note shows unless
    // there is a block between the two of you.
    const rows = await prisma.note.findMany({
      where: { chapterId, OR: [{ authorId: userId }, { shared: true, authorId: { notIn: hidden } }] },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: NOTE_SELECT,
    });
    const notes = await toNoteOut(rows, {
      userId,
      projectId: params.id,
      isOwner: isOwner(role),
      mode: project?.collaborationMode ?? "solo",
    });
    return NextResponse.json({ notes, canShare: canEdit(role) });
  } catch (err) {
    const notReady = notesNotReady(err);
    if (notReady) return notReady;
    throw err;
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const role = await getProjectRole(userId, params.id);
  if (!role) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const data = await req.json().catch(() => null);
  const chapterId = typeof data?.chapterId === "string" ? data.chapterId : "";
  const body = typeof data?.body === "string" ? data.body.trim() : "";
  const quote = typeof data?.quote === "string" && data.quote.trim() ? data.quote.trim().slice(0, NOTE_QUOTE_MAX) : null;
  const shared = data?.shared === true;

  if (!body) return NextResponse.json({ error: "Write something first." }, { status: 400 });
  if (body.length > NOTE_BODY_MAX) {
    return NextResponse.json({ error: `A note can be up to ${NOTE_BODY_MAX.toLocaleString()} characters.` }, { status: 400 });
  }
  if (shared && !canEdit(role)) {
    return NextResponse.json({ error: "Only editors can share a note with collaborators." }, { status: 403 });
  }
  if (!(await chapterInProject(chapterId, params.id))) {
    return NextResponse.json({ error: "Chapter not found." }, { status: 404 });
  }

  try {
    const count = await prisma.note.count({ where: { chapterId, authorId: userId } });
    if (count >= NOTES_PER_CHAPTER_MAX) {
      return NextResponse.json({ error: "You have a lot of notes on this chapter already. Delete some first." }, { status: 400 });
    }
    const [row, project] = await Promise.all([
      prisma.note.create({
        data: { projectId: params.id, chapterId, authorId: userId, body, quote, shared },
        select: NOTE_SELECT,
      }),
      prisma.project.findUnique({ where: { id: params.id }, select: { collaborationMode: true } }),
    ]);
    const [note] = await toNoteOut([row], {
      userId,
      projectId: params.id,
      isOwner: isOwner(role),
      mode: project?.collaborationMode ?? "solo",
    });
    return NextResponse.json({ note }, { status: 201 });
  } catch (err) {
    const notReady = notesNotReady(err);
    if (notReady) return notReady;
    throw err;
  }
}
