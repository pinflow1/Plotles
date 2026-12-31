import { NextRequest, NextResponse } from "next/server";
import type { CollaboratorRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { canEdit, getProjectRole, isOwner } from "@/lib/access";
import { NEXT_UP_MAX, type NextUpResponse } from "@/lib/next-up-types";
import { clearNextUp, readNextUp, saveNextUp, withNextUpTable } from "@/lib/next-up";

// "Next up": one saved line per chapter per writer, for the next sitting. It is
// private to its writer unless they share it, and only owners and editors can
// share. See lib/next-up.ts.

type Allowed = { userId: string; role: CollaboratorRole };
type Ctx = { params: { id: string } };

async function authorize(projectId: string, chapterId: string): Promise<Allowed | NextResponse> {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const role = await getProjectRole(userId, projectId);
  if (!role) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const chapter = chapterId
    ? await prisma.chapter.findFirst({ where: { id: chapterId, projectId }, select: { id: true } })
    : null;
  if (!chapter) return NextResponse.json({ error: "Chapter not found." }, { status: 404 });
  return { userId, role };
}

async function snapshot(who: Allowed, projectId: string, chapterId: string): Promise<NextUpResponse> {
  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { collaborationMode: true } });
  const lines = await readNextUp({
    userId: who.userId,
    projectId,
    chapterId,
    isOwner: isOwner(who.role),
    mode: project?.collaborationMode ?? "solo",
  });
  return { ...lines, canShare: canEdit(who.role) };
}

async function guard(run: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await withNextUpTable(run);
  } catch (err) {
    console.error("Next up request failed", err);
    return NextResponse.json({ error: "Next up isn't available right now. Please try again." }, { status: 503 });
  }
}

export async function GET(req: NextRequest, { params }: Ctx) {
  const chapterId = req.nextUrl.searchParams.get("chapterId") ?? "";
  const who = await authorize(params.id, chapterId);
  if (who instanceof NextResponse) return who;
  return guard(async () => NextResponse.json(await snapshot(who, params.id, chapterId)));
}

export async function POST(req: NextRequest, { params }: Ctx) {
  const data = await req.json().catch(() => null);
  const chapterId = typeof data?.chapterId === "string" ? data.chapterId : "";
  // One line: any run of spaces or line breaks becomes a single space.
  const body = typeof data?.body === "string" ? data.body.replace(/\s+/g, " ").trim() : "";
  const shared = data?.shared === true;

  const who = await authorize(params.id, chapterId);
  if (who instanceof NextResponse) return who;
  if (!body) return NextResponse.json({ error: "Write a line first." }, { status: 400 });
  if (body.length > NEXT_UP_MAX) {
    return NextResponse.json({ error: `A next-up line can be up to ${NEXT_UP_MAX} characters.` }, { status: 400 });
  }
  if (shared && !canEdit(who.role)) {
    return NextResponse.json({ error: "Only editors can share a line with collaborators." }, { status: 403 });
  }

  return guard(async () => {
    await saveNextUp({ userId: who.userId, projectId: params.id, chapterId, body, shared });
    return NextResponse.json(await snapshot(who, params.id, chapterId));
  });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const chapterId = req.nextUrl.searchParams.get("chapterId") ?? "";
  const who = await authorize(params.id, chapterId);
  if (who instanceof NextResponse) return who;
  return guard(async () => {
    await clearNextUp({ userId: who.userId, chapterId });
    return NextResponse.json(await snapshot(who, params.id, chapterId));
  });
}
