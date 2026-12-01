import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

// Moderators are named in the ADMIN_EMAILS setting in Vercel (comma-separated).
// Emails are stored lowercase and are unique, so only the person who
// registered an address can sign in as it. That's why the address must be one
// someone has already signed up with: add an address nobody has registered yet
// and the first person to register it would become a moderator.
function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string): boolean {
  return adminEmails().includes(email.trim().toLowerCase());
}

/** The signed-in writer's id if they are a moderator, otherwise null. */
export async function getAdminUserId(): Promise<string | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  return user && isAdminEmail(user.email) ? userId : null;
}
