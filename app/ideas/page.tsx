import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { activeProfile, readSessionUserId } from "@/lib/auth";
import { IdeasView } from "@/components/ideas/IdeasView";

export default async function IdeasPage() {
  const userId = await readSessionUserId();
  if (!userId) redirect("/login?next=/ideas");

  // The writer's own row carries the account check (suspendedAt, see activeProfile), so it is made
  // in the same batch as the ideas instead of in a trip of its own ahead of them.
  const [ideas, account] = await Promise.all([
    prisma.idea.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }),
    prisma.user.findUnique({ where: { id: userId }, select: { penName: true, avatarUrl: true, suspendedAt: true } }),
  ]);
  const user = activeProfile(account);
  if (!user) redirect("/login?next=/ideas");

  return <IdeasView initialIdeas={ideas} user={user} />;
}
