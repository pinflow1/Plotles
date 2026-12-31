import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { getProjectRole, isOwner } from "@/lib/access";
import { BetaManageView } from "@/components/beta/BetaManageView";

export default async function BetaManagePage({ params }: { params: { projectId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) redirect(`/login?next=/projects/${params.projectId}/beta`);

  const role = await getProjectRole(userId, params.projectId);
  if (!role) notFound();
  // Sending a story out and choosing its readers is for the owner alone.
  if (!isOwner(role)) redirect(`/projects/${params.projectId}`);

  const project = await prisma.project.findUnique({ where: { id: params.projectId }, select: { title: true } });
  if (!project) notFound();

  return <BetaManageView projectId={params.projectId} title={project.title} />;
}
