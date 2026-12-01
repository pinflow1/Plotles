import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, verifySession } from "@/lib/session-token";

// Imports from lib/session-token, not lib/auth: this runs on the Edge, where
// the database client can't be imported.
//
// It only guards the signed-in areas. A valid cookie isn't proof of an active
// account (it can belong to one that was suspended or deleted), so it never
// sends anyone away from /login or /register — app/(auth)/layout.tsx does
// that, after checking the account. Doing it here looped forever for those
// people: /dashboard sent them to /login, and /login sent them back.
const PROTECTED_PREFIXES = ["/dashboard", "/projects", "/settings", "/editor", "/admin"];

export async function middleware(req: NextRequest) {
  const token = req.cookies.get(AUTH_COOKIE)?.value;
  const session = token ? await verifySession(token) : null;
  const { pathname } = req.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));

  if (isProtected && !session) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/projects/:path*", "/settings/:path*", "/editor/:path*", "/admin/:path*"],
};
