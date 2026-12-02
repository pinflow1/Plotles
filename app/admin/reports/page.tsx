import { notFound } from "next/navigation";
import { getAdminUserId } from "@/lib/admin";
import { ReportsInbox } from "@/components/admin/ReportsInbox";

// The moderation inbox. Moderators only (the ADMIN_EMAILS setting in Vercel);
// everyone else gets the ordinary "not found" page, so it doesn't admit to
// existing.
export default async function AdminReportsPage() {
  if (!(await getAdminUserId())) notFound();
  return <ReportsInbox />;
}
