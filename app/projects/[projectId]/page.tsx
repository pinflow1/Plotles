import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { activeProfile, readSessionUserId } from "@/lib/auth";
import { getProjectRole } from "@/lib/access";
import { coverSrc } from "@/lib/cover-src";
import { ProjectView } from "@/components/projects/ProjectView";

export default async function ProjectPage({ params }: { params: { projectId: string } }) {
  const userId = await readSessionUserId();
  if (!userId) redirect(`/login?next=/projects/${params.projectId}`);

  // One batch instead of three trips in a row: the permission check, the story, and the writer's own
  // row (which carries the account check, see activeProfile). A story the writer isn't in is read too
  // and thrown away unseen: notFound() below sends them the same 404 as before.
  const [role, project, account] = await Promise.all([
    getProjectRole(userId, params.projectId),
    prisma.project.findUnique({
      where: { id: params.projectId },
      include: { chapters: { orderBy: { orderIndex: "asc" } } },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { penName: true, avatarUrl: true, suspendedAt: true } }),
  ]);
  const user = activeProfile(account);
  if (!user) redirect(`/login?next=/projects/${params.projectId}`);
  if (!role || !project) notFound();

  // The page never needs the owner's user id, and on an Anonymous Duo it
  // would let the partner look the owner up — only the owner gets it.
  const ownerId = role === "owner" ? project.ownerId : "";

  // The cover goes to the browser as a short link it can keep, not as the
  // picture's own text (see lib/cover-src.ts).
  return <ProjectView initialProject={{ ...project, coverUrl: coverSrc(project), ownerId, role }} user={user} />;
}
