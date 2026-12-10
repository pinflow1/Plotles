import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { canEdit, getProjectRole, isOwner } from "@/lib/access";
import { notesNotReady } from "@/lib/notes";

type Ctx = { params: { id: string; noteId: string } };

// Share or unshare a note. Only the writer of a note can do this, and only
// owners and editors can share (anyone can take a note back to private).
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const role = await getProjectRole(userId, params.id);
  if (!role) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const data = await req.json().catch(() => null);
  if (typeof data?.shared !== "boolean") return NextResponse.json({ error: "Nothing to change." }, { status: 400 });
  if (data.shared && !canEdit(role)) {
    return NextResponse.json({ error: "Only editors can share a note with collaborators." }, { status: 403 });
  }

  try {
    const note = await prisma.note.findFirst({ where: { id: params.noteId, projectId: params.id }, select: { authorId: true } });
    if (!note) return NextResponse.json({ error: "Not found." }, { status: 404 });
    if (note.authorId !== userId) {
      return NextResponse.json({ error: "Only the writer of a note can change it." }, { status: 403 });
    }
    await prisma.note.update({ where: { id: params.noteId }, data: { shared: data.shared } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const notReady = notesNotReady(err);
    if (notReady) return notReady;
    throw err;
  }
}

// A writer can delete their own notes. The story's owner can also delete a
// shared note someone else wrote on their story, but never a private one.
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const role = await getProjectRole(userId, params.id);
  if (!role) return NextResponse.json({ error: "Not found." }, { status: 404 });

  try {
    const note = await prisma.note.findFirst({
      where: { id: params.noteId, projectId: params.id },
      select: { authorId: true, shared: true },
    });
    if (!note) return NextResponse.json({ error: "Not found." }, { status: 404 });
    const allowed = note.authorId === userId || (isOwner(role) && note.shared);
    if (!allowed) return NextResponse.json({ error: "You cannot delete this note." }, { status: 403 });
    await prisma.note.delete({ where: { id: params.noteId } });
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    const notReady = notesNotReady(err);
    if (notReady) return notReady;
    throw err;
  }
}
