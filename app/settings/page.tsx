import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { activeProfile, readSessionUserId } from "@/lib/auth";
import { SettingsView } from "@/components/settings/SettingsView";

export default async function SettingsPage() {
  const userId = await readSessionUserId();
  if (!userId) redirect("/login?next=/settings");

  // The writer's own row is also the account check (suspendedAt, see activeProfile), so there is one
  // trip here, not a check followed by a load.
  const account = await prisma.user.findUnique({
    where: { id: userId },
    select: { penName: true, email: true, avatarUrl: true, bio: true, realName: true, genres: true, interests: true, suspendedAt: true },
  });
  const user = activeProfile(account);
  if (!user) redirect("/login?next=/settings");

  return <SettingsView user={user} />;
}
