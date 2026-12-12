import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { activeProfile, readSessionUserId } from "@/lib/auth";
import { coverSrc } from "@/lib/cover-src";
import { ProjectsView, type ProjectListItem } from "@/components/projects/ProjectsView";

export default async function ProjectsPage() {
  const userId = await readSessionUserId();
  if (!userId) redirect("/login?next=/projects");

  // The writer's own row carries the account check (suspendedAt, see activeProfile), so it is made
  // in the same batch as the list instead of in a trip of its own ahead of it.
  const [access, account] = await Promise.all([
    // Everything this writer can open — their own stories and ones they've been
    // let into — newest activity first, same order as the Dashboard. Fields are
    // picked one by one so the owner's id never travels with the list.
    prisma.projectAccess.findMany({
      where: { userId },
      select: {
        role: true,
        project: {
          select: {
            id: true,
            title: true,
            coverUrl: true,
            status: true,
            goalWordCount: true,
            deadline: true,
            updatedAt: true,
            chapters: { select: { title: true, wordCount: true, updatedAt: true } },
            _count: { select: { access: true } },
          },
        },
      },
      orderBy: { project: { updatedAt: "desc" } },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { penName: true, avatarUrl: true, suspendedAt: true } }),
  ]);
  const user = activeProfile(account);
  if (!user) redirect("/login?next=/projects");

  const projects: ProjectListItem[] = access.map(({ role, project: p }) => {
    const current = [...p.chapters].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0];
    return {
      id: p.id,
      title: p.title,
      coverUrl: coverSrc(p),
      status: p.status,
      goalWordCount: p.goalWordCount,
      deadline: p.deadline,
      updatedAt: p.updatedAt,
      role,
      collaboratorCount: p._count.access,
      currentChapter: current?.title ?? null,
      totalWords: p.chapters.reduce((sum, c) => sum + c.wordCount, 0),
    };
  });

  return <ProjectsView projects={projects} user={user} />;
}
