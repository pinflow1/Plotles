import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { ownerLabel } from "@/lib/beta";
import { JoinView } from "@/components/beta/JoinView";

export default async function BetaJoinPage({ params }: { params: { token: string } }) {
  const userId = await getSessionUserId();
  if (!userId) redirect(`/login?next=/beta/join/${params.token}`);

  let title: string | null = null;
  let owner: string | null = null;
  try {
    const link = await prisma.betaReader.findUnique({
      where: { token: params.token },
      select: {
        status: true,
        project: {
          select: {
            title: true,
            collaborationMode: true,
            access: { where: { role: "owner" }, select: { user: { select: { penName: true } } } },
          },
        },
      },
    });
    if (link && link.status === "link") {
      title = link.project.title;
      owner = ownerLabel(link.project.collaborationMode, link.project.access[0]?.user.penName);
    }
  } catch {
    // The beta-reading tables may not exist yet, and then no link can either.
  }

  return <JoinView token={params.token} title={title} owner={owner} />;
}
