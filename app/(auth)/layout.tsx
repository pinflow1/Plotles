import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";

// Someone who is already signed in has no business on the sign-in or sign-up
// screens. This used to be the middleware's job, but the middleware only sees
// the cookie — it can't tell an active account from a suspended or deleted
// one, and bouncing those people to /dashboard (which bounces them back here)
// looped forever. Here the account is checked first.
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  let signedIn = false;
  try {
    signedIn = (await getSessionUserId()) !== null;
  } catch {
    // Database trouble: show the form rather than a crash.
  }
  if (signedIn) redirect("/dashboard");
  return <>{children}</>;
}
