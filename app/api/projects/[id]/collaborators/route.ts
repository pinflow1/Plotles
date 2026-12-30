import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { getProjectRole, isOwner } from "@/lib/access";
import { blockedWith } from "@/lib/blocks";
import { ANONYMOUS_MODES, ANONYMOUS_OWNER_LABEL, anonymousLabel } from "@/lib/anonymous";
import { styleChangeBlocker } from "@/lib/style-change";
import type { CollaboratorRole } from "@prisma/client";

const ACCESS_SELECT = {
  id: true,
  role: true,
  isAnonymous: true,
  anonymousNumber: true,
  user: { select: { id: true, penName: true, realName: true } },
} as const;
const REQUEST_SELECT = {
  id: true,
  role: true,
  message: true,
  createdAt: true,
  recipient: { select: { id: true, penName: true, avatarUrl: true } },
} as const;

const INCOMING_SELECT = {
  id: true,
  role: true,
  message: true,
  createdAt: true,
  initiator: { select: { id: true, penName: true, avatarUrl: true, bio: true, genres: true } },
} as const;

type CollaboratorOut = {
  id: string;
  userId: string;
  role: CollaboratorRole;
  label: string;
  anonymous: boolean;
  anonymousNumber: number | null;
  isYou: boolean;
  reveal?: { penName: string; realName: string | null };
};

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const role = await getProjectRole(userId, params.id);
  if (!role) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const viewerIsOwner = isOwner(role);

  const project = await prisma.project.findUnique({
    where: { id: params.id },
    select: { ownerId: true, collaborationMode: true, maxParticipants: true },
  });
  // Someone who is already in the story stays in it, blocked or not. Only a
  // new join request from a blocked writer is kept out of sight.
  const hidden = await blockedWith(userId);

  const [access, sentRequests, incomingRequests] = await Promise.all([
    prisma.projectAccess.findMany({ where: { projectId: params.id }, select: ACCESS_SELECT }),
    // Owner picked this person directly — waiting on them to respond.
    prisma.collaborationRequest.findMany({
      where: { projectId: params.id, status: "pending", initiatorId: project?.ownerId },
      select: REQUEST_SELECT,
      orderBy: { createdAt: "desc" },
    }),
    // Someone found this story and asked to join — waiting on the owner.
    prisma.collaborationRequest.findMany({
      where: { projectId: params.id, status: "pending", initiatorId: { not: project?.ownerId, notIn: hidden } },
      select: INCOMING_SELECT,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // What this viewer may know about each participant. On an anonymous story
  // a participant is only ever "Anonymous Writer NN": other writers get no
  // name and no user id (an id would let them look the person up), and the
  // owner gets the real identity separately, as `reveal`, to show when they
  // tap the label.
  // On an Anonymous Duo the owner is anonymous to their partner too — both
  // sides start out not knowing each other.
  const hideOwner = !viewerIsOwner && project?.collaborationMode === "anonymous_duo";

  const collaborators = access.map((a): CollaboratorOut => {
    const isYou = a.user.id === userId;
    if (hideOwner && a.role === "owner") {
      return { id: a.id, userId: a.id, role: a.role, label: ANONYMOUS_OWNER_LABEL, anonymous: true, anonymousNumber: null, isYou: false };
    }
    // The owner is never anonymous, whatever the row says.
    const anonymous = a.isAnonymous && a.role !== "owner";
    if (!anonymous) {
      return { id: a.id, userId: a.user.id, role: a.role, label: a.user.penName, anonymous: false, anonymousNumber: null, isYou };
    }
    return {
      id: a.id,
      userId: viewerIsOwner ? a.user.id : a.id,
      role: a.role,
      label: anonymousLabel(a.anonymousNumber),
      anonymous: true,
      anonymousNumber: a.anonymousNumber,
      isYou,
      ...(viewerIsOwner ? { reveal: { penName: a.user.penName, realName: a.user.realName } } : {}),
    };
  });
  // Owner first, then named writers, then Anonymous Writer 01, 02, …
  const rank = (c: CollaboratorOut) => (c.role === "owner" ? 0 : c.anonymous ? 2 : 1);
  collaborators.sort((a, b) => rank(a) - rank(b) || (a.anonymousNumber ?? 0) - (b.anonymousNumber ?? 0));

  // On an anonymous story, only the owner sees who has been invited or has
  // asked to join: a name on that list that turns into "Anonymous Writer
  // 04" a moment later would give the game away.
  const hideRequests = !viewerIsOwner && !!project && ANONYMOUS_MODES.includes(project.collaborationMode);

  // How the story is written, for the owner only: what it is now, and whether it
  // can be changed (only while nobody else is in it and no invites are open).
  let style = null;
  if (viewerIsOwner && project) {
    const reason = await styleChangeBlocker(prisma, params.id, userId);
    style = { mode: project.collaborationMode, maxParticipants: project.maxParticipants, canChange: !reason, reason };
  }

  return NextResponse.json({
    collaborators,
    pendingRequests: hideRequests ? [] : sentRequests,
    incomingRequests: hideRequests ? [] : incomingRequests,
    // An Anonymous Duo with only its owner in it is waiting to be matched.
    waitingForPartner: project?.collaborationMode === "anonymous_duo" && access.length < 2,
    style,
  });
}

// Sends a request to a Plotless user found by pen name search (see
// /api/users/search) — no email. Creates a pending request, not instant
// access; the recipient has to accept it (see
// /api/collaboration-requests/[id]). Owner only.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const role = await getProjectRole(userId, params.id);
  if (!isOwner(role)) return NextResponse.json({ error: "Only the owner can invite collaborators." }, { status: 403 });

  const body = await req.json().catch(() => null);
  const recipientId = typeof body?.userId === "string" ? body.userId : "";
  const inviteRole = body?.role === "edit" ? "edit" : "view";
  const message = typeof body?.message === "string" && body.message.trim() ? body.message.trim().slice(0, 280) : null;
  if (!recipientId) return NextResponse.json({ error: "Pick someone to invite." }, { status: 400 });
  if (recipientId === userId) return NextResponse.json({ error: "That's your own account." }, { status: 400 });

  const project = await prisma.project.findUnique({ where: { id: params.id }, select: { collaborationMode: true } });
  if (project?.collaborationMode === "anonymous_duo") {
    return NextResponse.json({ error: "An Anonymous Duo partner is matched, not invited." }, { status: 400 });
  }

  const existingAccess = await prisma.projectAccess.findUnique({
    where: { projectId_userId: { projectId: params.id, userId: recipientId } },
  });
  if (existingAccess) {
    return NextResponse.json({ error: "This person already has access to the project." }, { status: 409 });
  }

  try {
    const request = await prisma.collaborationRequest.create({
      data: { projectId: params.id, initiatorId: userId, recipientId, role: inviteRole, message },
      select: REQUEST_SELECT,
    });
    return NextResponse.json({ request }, { status: 201 });
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "P2002") {
      return NextResponse.json({ error: "There's already a pending invite out to this person." }, { status: 409 });
    }
    throw err;
  }
}
