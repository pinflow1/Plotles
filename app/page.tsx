import { redirect } from "next/navigation";
import { readSessionUserId } from "@/lib/auth";

export default async function RootPage() {
  // The installed app opens here, so this makes no database trip: the cookie decides where to
  // go, and /dashboard checks the account itself, sending a suspended or deleted writer to /login.
  const userId = await readSessionUserId();
  redirect(userId ? "/dashboard" : "/login");
}
