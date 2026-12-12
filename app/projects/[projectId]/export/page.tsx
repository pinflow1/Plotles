import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { activeProfile, readSessionUserId } from "@/lib/auth";
import { canEdit, getProjectRole } from "@/lib/access";
import { ANONYMOUS_MODES } from "@/lib/anonymous";
import { ExportView } from "@/components/projects/ExportView";

export default async function ExportPage({ params }: { params: { projectId: string } }) {
  const userId = await readSessionUserId();
  if (!userId) redirect(`/login?next=/projects/${params.projectId}/export`);

  // One batch instead of three trips in a row: the permission check, the story's counts, and the
  // account check (see activeProfile). Only the word counts are read, and what the page shows is
  // decided below exactly as before: nothing is handed over unless the writer may edit this story.
  const [role, project, account] = await Promise.all([
    getProjectRole(userId, params.projectId),
    prisma.project.findUnique({
      where: { id: params.projectId },
      select: { id: true, title: true, collaborationMode: true, chapters: { select: { wordCount: true } } },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { suspendedAt: true } }),
  ]);
  if (!activeProfile(account)) redirect(`/login?next=/projects/${params.projectId}/export`);
  if (!role) notFound();
  // Exporting hands over the whole manuscript, so it's for the owner and editors.
  if (!canEdit(role)) redirect(`/projects/${params.projectId}`);
  if (!project) notFound();

  return (
    <ExportView
      project={{
        id: project.id,
        title: project.title,
        chapterCount: project.chapters.length,
        wordCount: project.chapters.reduce((sum, c) => sum + c.wordCount, 0),
        anonymous: ANONYMOUS_MODES.includes(project.collaborationMode),
      }}
    />
  );
}
