import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE, verifySession } from "@/lib/session-token";

// The cookie helpers moved to lib/session-token.ts (the middleware needs them
// on the Edge, where this file's database import can't go). Re-exported so every
// existing import from "@/lib/auth" keeps working.
export * from "@/lib/session-token";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Who the session cookie says is signed in, from the cookie alone: no database trip.
 *
 * This does not check the account. The cookie outlives it by up to 30 days, so
 * whoever calls this must also check the writer's own row with activeProfile()
 * below, and treat a missing or suspended one as signed out. Pages do that in
 * the same batch as their other queries, so the check no longer makes every page
 * wait a database trip before it starts loading. Anything that changes data keeps
 * using getSessionUserId().
 */
export async function readSessionUserId(): Promise<string | null> {
  const token = cookies().get(AUTH_COOKIE)?.value;
  if (!token) return null;
  const session = await verifySession(token);
  return session ? session.userId : null;
}

/**
 * The account test that getSessionUserId() applies, for a writer's row that was
 * loaded with `suspendedAt: true`. Null when the row is missing (a deleted
 * account) or suspended; otherwise the row without `suspendedAt`, ready to hand
 * to the page as it always was.
 */
export function activeProfile<T extends { suspendedAt: Date | null }>(row: T | null): Omit<T, "suspendedAt"> | null {
  if (!row || row.suspendedAt) return null;
  const { suspendedAt, ...profile } = row;
  void suspendedAt;
  return profile;
}

/**
 * Reads and verifies the session cookie. Use in Server Components and Route Handlers.
 *
 * A valid cookie isn't enough: it outlives the account for up to 30 days. A
 * suspended or deleted account counts as signed out, straight away.
 */
export async function getSessionUserId(): Promise<string | null> {
  const userId = await readSessionUserId();
  if (!userId) return null;

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { suspendedAt: true } });
  if (!user || user.suspendedAt) return null;
  return userId;
}
