import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminUserId, isAdminEmail } from "@/lib/admin";

// What a moderator can do with one report. The report id is read from the URL
// path, so the folder name can't break it.
//   dismiss      nothing to act on — closes this report
//   suspend      the reported writer can't sign in and is signed out now;
//                closes every open report about them
//   unsuspend    lifts a suspension (an appeal, a mistake)
//   hide_story   takes a reported story out of Find Stories and previews;
//                its owner and collaborators keep their access
//   unhide_story puts it back
const ACTIONS = ["dismiss", "suspend", "unsuspend", "hide_story", "unhide_story"] as const;

export async function POST(req: NextRequest) {
  if (!(await getAdminUserId())) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const id = req.nextUrl.pathname.split("/").filter(Boolean).pop() ?? "";
  const body = await req.json().catch(() => null);
  const action = ACTIONS.find((a) => a === body?.action);
  if (!action) return NextResponse.json({ error: "Unknown action." }, { status: 400 });

  try {
    const report = await prisma.report.findUnique({
      where: { id },
      select: { id: true, targetType: true, targetUserId: true, targetProjectId: true },
    });
    if (!report) return NextResponse.json({ error: "Report not found." }, { status: 404 });
    const now = new Date();

    if (action === "dismiss") {
      await prisma.report.update({ where: { id }, data: { status: "resolved", resolution: "dismissed", resolvedAt: now } });
    } else if (action === "suspend" || action === "unsuspend") {
      if (!report.targetUserId) return NextResponse.json({ error: "This report has no writer to act on." }, { status: 400 });
      const target = await prisma.user.findUnique({ where: { id: report.targetUserId }, select: { email: true } });
      if (!target) return NextResponse.json({ error: "That writer no longer exists." }, { status: 404 });

      if (action === "suspend") {
        if (isAdminEmail(target.email)) return NextResponse.json({ error: "That's a moderator account." }, { status: 400 });
        await prisma.$transaction([
          prisma.user.update({ where: { id: report.targetUserId }, data: { suspendedAt: now } }),
          prisma.report.updateMany({
            where: { targetUserId: report.targetUserId, status: "open" },
            data: { status: "resolved", resolution: "writer suspended", resolvedAt: now },
          }),
        ]);
      } else {
        await prisma.user.update({ where: { id: report.targetUserId }, data: { suspendedAt: null } });
      }
    } else {
      if (report.targetType !== "story" || !report.targetProjectId) {
        return NextResponse.json({ error: "This report isn't about a story." }, { status: 400 });
      }
      if (action === "hide_story") {
        await prisma.$transaction([
          prisma.project.update({ where: { id: report.targetProjectId }, data: { moderationHidden: true } }),
          prisma.report.update({ where: { id }, data: { status: "resolved", resolution: "story hidden", resolvedAt: now } }),
        ]);
      } else {
        await prisma.project.update({ where: { id: report.targetProjectId }, data: { moderationHidden: false } });
      }
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/admin/reports/[id] failed", err);
    return NextResponse.json({ error: "That didn't work. Please try again." }, { status: 500 });
  }
}

