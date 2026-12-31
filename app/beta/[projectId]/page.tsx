import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { ReaderView } from "@/components/beta/ReaderView";

// A beta reader's view of a story. Whether they may read it is checked by the
// routes the view calls.
export default async function BetaReadPage({ params }: { params: { projectId: string } }) {
  const userId = await getSessionUserId();
  if (!userId) redirect(`/login?next=/beta/${params.projectId}`);
  return <ReaderView projectId={params.projectId} />;
}
