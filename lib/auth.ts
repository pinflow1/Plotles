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
 * Reads and verifies the session cookie. Use in Server Components and Route Handlers.
 *
 * A valid cookie isn't enough: it outlives the account for up to 30 days. A
 * suspended or deleted account counts as signed out, straight away.
 */
export async function getSessionUserId(): Promise<string | null> {
  const token = cookies().get(AUTH_COOKIE)?.value;
  if (!token) return null;
  const session = await verifySession(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { suspendedAt: true } });
  if (!user || user.suspendedAt) return null;
  return session.userId;
}
