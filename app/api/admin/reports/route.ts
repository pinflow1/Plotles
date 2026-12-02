import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminUserId } from "@/lib/admin";

// The moderation inbox's list. Anyone who isn't a moderator gets a plain
// "not found", so the page doesn't even admit to existing.
//   GET /api/admin/reports            open reports, oldest first
//   GET /api/admin/reports?status=resolved   closed reports, newest first
export async function GET(req: NextRequest) {
  if (!(await getAdminUserId())) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const resolved = req.nextUrl.searchParams.get("status") === "resolved";
  try {
    const reports = await prisma.report.findMany({
      where: { status: resolved ? "resolved" : "open" },
      orderBy: resolved ? { resolvedAt: "desc" } : { createdAt: "asc" },
      take: 100,
      select: {
        id: true,
        targetType: true,
        reason: true,
        details: true,
        snapshot: true,
        status: true,
        resolution: true,
        createdAt: true,
        resolvedAt: true,
        reporter: { select: { penName: true } },
        targetUser: { select: { id: true, penName: true, email: true, suspendedAt: true } },
        targetProject: { select: { id: true, title: true, moderationHidden: true } },
      },
    });
    return NextResponse.json({ reports });
  } catch (err) {
    console.error("GET /api/admin/reports failed", err);
    return NextResponse.json({ error: "Couldn't load the reports." }, { status: 500 });
  }
}

