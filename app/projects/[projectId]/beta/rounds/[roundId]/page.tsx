import { notFound, redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { getProjectRole, isOwner } from "@/lib/access";
import { RoundFeedbackView } from "@/components/beta/RoundFeedbackView";

export default async function RoundFeedbackPage({ params }: { params: { projectId: string; roundId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) redirect(`/login?next=/projects/${params.projectId}/beta/rounds/${params.roundId}`);

  const role = await getProjectRole(userId, params.projectId);
  if (!role) notFound();
  // What readers said about a story is for its owner alone.
  if (!isOwner(role)) redirect(`/projects/${params.projectId}`);

  return <RoundFeedbackView projectId={params.projectId} roundId={params.roundId} />;
}
