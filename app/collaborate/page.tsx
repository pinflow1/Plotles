import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { activeProfile, readSessionUserId } from "@/lib/auth";
import { CollaborateView } from "@/components/collaborate/CollaborateView";

export default async function CollaboratePage() {
  const userId = await readSessionUserId();
  if (!userId) redirect("/login?next=/collaborate");

  // The writer's own row is also the account check (suspendedAt, see activeProfile), so there is one
  // trip here, not a check followed by a load.
  const account = await prisma.user.findUnique({
    where: { id: userId },
    select: { penName: true, avatarUrl: true, suspendedAt: true },
  });
  const user = activeProfile(account);
  if (!user) redirect("/login?next=/collaborate");

  return <CollaborateView user={user} />;
    }
